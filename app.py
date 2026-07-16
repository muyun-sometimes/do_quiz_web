from flask import Flask, request, jsonify, render_template
import json
import os
import requests
import time
import re
import docx
import pdfplumber
from io import BytesIO
import win32com.client as win32
import tempfile
import pythoncom

app = Flask(__name__, template_folder='templates')

# ---------- 配置管理 ----------
CONFIG_FILE = "config.json"

def load_config():
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def save_config(config):
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(config, f, ensure_ascii=False, indent=2)

# ---------- 辅助：去除 Markdown 标记 ----------
def clean_markdown(text):
    text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
    text = re.sub(r'\*(.+?)\*', r'\1', text)
    text = re.sub(r'^#+\s*', '', text, flags=re.MULTILINE)
    text = re.sub(r'^>\s*', '', text, flags=re.MULTILINE)
    text = re.sub(r'`(.+?)`', r'\1', text)
    return text.strip()

# ---------- AI 解析函数 ----------
def generate_explanation(question_text, correct_answer, options=None):
    config = load_config()
    api_key = config.get("deepseek_api_key", "")
    enabled = config.get("ai_enabled", False)
    model = config.get("model", "deepseek-chat")
    base_url = config.get("api_base", "https://api.deepseek.com/v1/chat/completions")
    
    if not enabled or not api_key:
        return "AI 解析未启用或未配置 API Key"
    
    try:
        if options:
            opts = options + [''] * (4 - len(options))
            prompt = f"""题目：{question_text}
选项：
A. {opts[0]}
B. {opts[1]}
C. {opts[2]}
D. {opts[3]}
正确答案：{correct_answer}

请用纯文本（不要使用任何 Markdown 符号，如 **、*、#、` 等）给出解析。
格式要求：
- 先说明正确答案（例如："正确答案：C"）。
- 然后逐个解释每个选项，每个选项的解释单独占一行，格式为：
  A选项：...
  B选项：...
  C选项：...
  D选项：...
- 解析简洁明了，总字数不超过 200 字。
- 只输出纯文本，不要使用任何格式标记。"""
        else:
            prompt = f"""题目：{question_text}
正确答案：{correct_answer}

请用纯文本（不要使用任何 Markdown 符号，如 **、*、#、` 等）给出解析。
要求：
- 先说明正确答案。
- 然后简要解释本题考点和理由。
- 解析简洁，不超过 150 字。
- 只输出纯文本，不要使用任何格式标记。"""
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        data = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.3,
            "max_tokens": 500
        }
        
        max_retries = 2
        timeout = 30
        last_error = None
        
        for attempt in range(max_retries + 1):
            try:
                resp = requests.post(base_url, headers=headers, json=data, timeout=timeout)
                if resp.status_code == 200:
                    result = resp.json()
                    raw = result["choices"][0]["message"]["content"].strip()
                    return clean_markdown(raw)
                else:
                    last_error = f"AI 请求失败（{resp.status_code}）：{resp.text[:100]}"
                    if attempt < max_retries:
                        time.sleep(2)
                        continue
                    return clean_markdown(last_error)
            except requests.exceptions.Timeout:
                last_error = f"AI 请求超时（已重试 {attempt+1} 次）"
                if attempt < max_retries:
                    time.sleep(2)
                    continue
                return clean_markdown(last_error)
            except Exception as e:
                last_error = f"AI 请求异常：{str(e)}"
                if attempt < max_retries:
                    time.sleep(2)
                    continue
                return clean_markdown(last_error)
        
        return "AI 解析失败，请稍后再试"
    except Exception as e:
        return f"AI 解析出错：{str(e)}"

# ---------- 题库清洗函数 ----------
def parse_choice_docx_paragraphs(paragraphs):
    questions = []
    blocks = []
    current = []
    for para in paragraphs:
        if re.match(r'^\d+[、\.]', para):
            if current:
                blocks.append(current)
            current = [para]
        else:
            if current:
                current.append(para)
    if current:
        blocks.append(current)

    for block in blocks:
        if not block:
            continue
        first = block[0]
        num_match = re.match(r'^(\d+)[、\.]\s*', first)
        if not num_match:
            continue
        num = int(num_match.group(1))
        rest = first[len(num_match.group(0)):].strip()

        ans_match = re.search(r'（([A-D])）', rest)
        if ans_match:
            answer = ans_match.group(1)
            question_text = re.sub(r'（[A-D]）\s*（\d+分）?', '', rest).strip()
        else:
            answer = None
            question_text = rest

        if not question_text:
            lines = []
            for line in block[1:]:
                if re.match(r'^[A-D][、\.]', line):
                    break
                lines.append(line)
            question_text = ' '.join(lines).strip()
            if not question_text:
                question_text = rest

        options = []
        for line in block:
            opt_match = re.match(r'^([A-D])[、\.]\s*(.*)', line)
            if opt_match:
                opt_text = opt_match.group(2).strip()
                opt_text = re.sub(r'（\d+分）$', '', opt_text).strip()
                options.append(opt_text)

        if answer is None:
            for line in block:
                m = re.search(r'答案[：:]\s*([A-D])', line)
                if m:
                    answer = m.group(1)
                    break

        q = {
            "type": "choice",
            "question": question_text,
            "options": options,
            "answer": answer,
            "explanation": ""
        }
        if answer is not None and len(options) >= 2:
            questions.append(q)
    return questions

def parse_judge_docx_paragraphs(paragraphs):
    questions = []
    current_q = None
    for para in paragraphs:
        text = para.strip()
        if not text:
            continue
        match = re.match(r'^(\d+)[、\.]\s*(.*)', text)
        if match:
            if current_q:
                questions.append(current_q)
            num = int(match.group(1))
            question_text = match.group(2).strip()
            question_text = re.sub(r'（\d+分）$', '', question_text).strip()
            current_q = {
                "type": "judge",
                "question": question_text,
                "answer": None,
                "explanation": ""
            }
            continue
        if current_q and current_q["answer"] is None:
            if text in ["正确", "错误"]:
                current_q["answer"] = (text == "正确")
            elif text.startswith("正确") or text.startswith("错误"):
                current_q["answer"] = text.startswith("正确")
    if current_q:
        questions.append(current_q)
    valid = [q for q in questions if q["answer"] is not None]
    return valid

def parse_fill_docx_paragraphs(paragraphs):
    questions = []
    blocks = []
    current = []
    for para in paragraphs:
        if re.match(r'^\d+[、\.]', para):
            if current:
                blocks.append(current)
            current = [para]
        else:
            if current:
                current.append(para)
    if current:
        blocks.append(current)

    for block in blocks:
        if not block:
            continue
        first = block[0]
        num_match = re.match(r'^(\d+)[、\.]\s*', first)
        if not num_match:
            continue
        num = int(num_match.group(1))
        rest = first[len(num_match.group(0)):].strip()

        answer = None
        question_text = rest

        m1 = re.search(r'\*\*\[([^\]]+)\]\*\*', question_text)
        if m1:
            answer = m1.group(1).strip()
            question_text = re.sub(r'\*\*\[[^\]]+\]\*\*', '____', question_text).strip()
        else:
            m2 = re.search(r'【([^】]+)】', question_text)
            if m2:
                answer = m2.group(1).strip()
                question_text = re.sub(r'【[^】]+】', '____', question_text).strip()
            else:
                m3 = re.search(r'（(.+)）$', question_text)
                if m3:
                    answer = m3.group(1).strip()
                    question_text = re.sub(r'（.+）$', '____', question_text).strip()

        if answer is None:
            for line in block[1:]:
                m1 = re.search(r'\*\*\[([^\]]+)\]\*\*', line)
                if m1:
                    answer = m1.group(1).strip()
                    break
                m2 = re.search(r'【([^】]+)】', line)
                if m2:
                    answer = m2.group(1).strip()
                    break
                if line in ["正确", "错误"]:
                    answer = line
                    break

        q = {
            "type": "fill",
            "question": question_text,
            "answer": answer,
            "explanation": ""
        }
        if answer is not None:
            questions.append(q)
    return questions

# ---------- 文本提取函数 ----------
def extract_text_from_docx(file_bytes):
    doc = docx.Document(BytesIO(file_bytes))
    return [p.text.strip() for p in doc.paragraphs if p.text.strip()]

def extract_text_from_pdf(file_bytes):
    text = ""
    with pdfplumber.open(BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text += page.extract_text() or ""
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    return lines

def convert_doc_to_docx(file_bytes):
    """将 .doc 字节流转换为 .docx 字节流（使用 Word COM）"""
    import pythoncom
    pythoncom.CoInitialize()
    with tempfile.NamedTemporaryFile(suffix='.doc', delete=False) as tmp_in:
        tmp_in.write(file_bytes)
        input_path = tmp_in.name
    output_path = input_path + 'x'
    try:
        word = win32.Dispatch("Word.Application")
        word.Visible = False
        doc = word.Documents.Open(input_path)
        doc.SaveAs(output_path, FileFormat=16)  # 16 = wdFormatXMLDocument
        doc.Close()
        word.Quit()
        with open(output_path, 'rb') as f:
            docx_bytes = f.read()
        return docx_bytes
    except Exception as e:
        raise Exception(f"转换 .doc 到 .docx 失败：{e}，请确保已安装 Microsoft Office Word。")
    finally:
        os.unlink(input_path)
        if os.path.exists(output_path):
            os.unlink(output_path)
        pythoncom.CoUninitialize()

def classify_and_parse(paragraphs):
    has_options = any(re.match(r'^[A-D][、\.]', p) for p in paragraphs)
    if has_options:
        return parse_choice_docx_paragraphs(paragraphs)
    has_judge = any(p in ["正确", "错误"] for p in paragraphs)
    if has_judge:
        return parse_judge_docx_paragraphs(paragraphs)
    return parse_fill_docx_paragraphs(paragraphs)

# ---------- 加载题库 ----------
def load_questions():
    if os.path.exists('questions.json'):
        with open('questions.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data.get('questions', [])
    return []

all_questions = load_questions()

type_map = {
    'choice': [q for q in all_questions if q['type'] == 'choice'],
    'judge': [q for q in all_questions if q['type'] == 'judge'],
    'fill': [q for q in all_questions if q['type'] == 'fill']
}

print(f"加载了 {len(all_questions)} 道题")
print(f"选择题: {len(type_map['choice'])} 道")
print(f"判断题: {len(type_map['judge'])} 道")
print(f"填空题: {len(type_map['fill'])} 道")

# ---------- 路由 ----------
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/questions')
def get_questions():
    q_type = request.args.get('type', 'choice')
    if q_type in type_map:
        return jsonify(type_map[q_type])
    return jsonify({'error': '无效题型'}), 400

@app.route('/api/version')
def get_version():
    try:
        mtime = os.path.getmtime('questions.json')
        return jsonify({'version': str(mtime)})
    except:
        return jsonify({'version': '0'})

@app.route('/api/submit', methods=['POST'])
def submit():
    data = request.get_json()
    q_id = data.get('id')
    user_answer = data.get('answer')
    correct_letter = data.get('correct_letter')

    q = next((q for q in all_questions if q['id'] == q_id), None)
    if not q:
        return jsonify({'error': '题目不存在'}), 404

    if correct_letter is not None:
        is_correct = (str(user_answer).strip().lower() == str(correct_letter).strip().lower())
    else:
        q_type = q['type']
        if q_type == 'choice':
            is_correct = (user_answer == q['answer'])
        elif q_type == 'judge':
            expected = 'A' if q.get('correctText', '').strip() in ('正确', 'true', '1', '是') else 'B'
            is_correct = (user_answer == expected)
        elif q_type == 'fill':
            is_correct = (str(user_answer).strip().lower() == str(q['answer']).strip().lower())
        else:
            is_correct = False

    return jsonify({
        'correct': is_correct,
        'explanation': q.get('explanation', '')
    })

@app.route('/api/explain', methods=['POST'])
def explain():
    data = request.get_json()
    q_id = data.get('id')
    q = next((q for q in all_questions if q['id'] == q_id), None)
    if not q:
        return jsonify({'error': '题目不存在'}), 404
    
    if q.get('explanation'):
        return jsonify({'explanation': q['explanation']})
    
    question_text = q['question']
    correct_answer = q.get('correctText', q['answer'])
    options = q.get('options', None)
    explanation = generate_explanation(question_text, correct_answer, options)
    q['explanation'] = explanation
    return jsonify({'explanation': explanation})

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    q_id = data.get('id')
    user_question = data.get('question', '')
    
    if not user_question.strip():
        return jsonify({'error': '请输入问题'}), 400
    
    context = ""
    if q_id:
        q = next((q for q in all_questions if q['id'] == q_id), None)
        if q:
            context = f"题目：{q['question']}\n正确答案：{q.get('correctText', q['answer'])}\n"
            if q.get('options'):
                context += "选项：" + ", ".join(q['options']) + "\n"
    
    config = load_config()
    api_key = config.get("deepseek_api_key", "")
    enabled = config.get("ai_enabled", False)
    model = config.get("model", "deepseek-chat")
    base_url = config.get("api_base", "https://api.deepseek.com/v1/chat/completions")
    
    if not enabled or not api_key:
        return jsonify({'error': 'AI 未启用或未配置 API Key'}), 403
    
    prompt = f"{context}用户提问：{user_question}\n请基于题目信息为用户提供清晰、准确的解答。注意：只输出纯文本，不要使用任何 Markdown 格式（如**、*、#等）。"
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    data = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.7,
        "max_tokens": 500
    }
    
    try:
        resp = requests.post(base_url, headers=headers, json=data, timeout=30)
        if resp.status_code == 200:
            result = resp.json()
            raw = result["choices"][0]["message"]["content"].strip()
            return jsonify({'reply': clean_markdown(raw)})
        else:
            return jsonify({'error': f'AI 请求失败（{resp.status_code}）'}), 500
    except Exception as e:
        return jsonify({'error': f'AI 请求异常：{str(e)}'}), 500

@app.route('/api/config', methods=['GET', 'POST'])
def config():
    if request.method == 'GET':
        cfg = load_config()
        if cfg.get('deepseek_api_key'):
            key = cfg['deepseek_api_key']
            cfg['deepseek_api_key'] = key[:6] + '****' + key[-4:] if len(key) > 10 else '****'
        return jsonify(cfg)
    else:
        data = request.get_json()
        cfg = load_config()
        for key in ['deepseek_api_key', 'ai_enabled', 'model', 'api_base']:
            if key in data:
                cfg[key] = data[key]
        save_config(cfg)
        return jsonify({'status': 'ok'})

# ---------- 导入题库路由（含 .doc 自动转换 + 去重） ----------
@app.route('/api/upload_questions', methods=['POST'])
def upload_questions():
    if 'file' not in request.files:
        return jsonify({'error': '未选择文件'}), 400
    file = request.files['file']
    filename = file.filename
    if not (filename.endswith('.docx') or filename.endswith('.pdf') or filename.endswith('.doc')):
        return jsonify({'error': '仅支持 .docx、.doc 和 .pdf 格式'}), 400

    file_bytes = file.read()
    try:
        # 根据文件类型提取文本
        if filename.endswith('.docx'):
            paragraphs = extract_text_from_docx(file_bytes)
        elif filename.endswith('.doc'):
            # 先转换为 docx
            docx_bytes = convert_doc_to_docx(file_bytes)
            paragraphs = extract_text_from_docx(docx_bytes)
        else:  # pdf
            paragraphs = extract_text_from_pdf(file_bytes)
        if not paragraphs:
            return jsonify({'error': '未能提取任何文本，请检查文件格式'}), 400

        new_qs = classify_and_parse(paragraphs)
        if not new_qs:
            return jsonify({'error': '未能解析出有效题目，请检查文档格式'}), 400

        # 加载已有题库
        existing = []
        if os.path.exists('questions.json'):
            with open('questions.json', 'r', encoding='utf-8') as f:
                existing_data = json.load(f)
                existing = existing_data.get('questions', [])

        # 去重特征集
        existing_features = set()
        for q in existing:
            key = (q.get('type'), q.get('question'), json.dumps(q.get('options', []), sort_keys=True))
            existing_features.add(key)

        added = 0
        skipped = 0
        for q in new_qs:
            key = (q.get('type'), q.get('question'), json.dumps(q.get('options', []), sort_keys=True))
            if key in existing_features:
                skipped += 1
                continue
            q['id'] = None
            existing.append(q)
            existing_features.add(key)
            added += 1

        # 重新编号
        for idx, q in enumerate(existing, 1):
            q['id'] = idx

        # 保存
        with open('questions.json', 'w', encoding='utf-8') as f:
            json.dump({"questions": existing}, f, ensure_ascii=False, indent=2)

        # 更新全局变量
        global all_questions, type_map
        all_questions = existing
        type_map = {
            'choice': [q for q in all_questions if q['type'] == 'choice'],
            'judge': [q for q in all_questions if q['type'] == 'judge'],
            'fill': [q for q in all_questions if q['type'] == 'fill']
        }

        return jsonify({
            'success': True,
            'added': added,
            'skipped': skipped,
            'total': len(existing),
            'message': f'导入完成：新增 {added} 道，跳过 {skipped} 道重复，当前共 {len(existing)} 道题'
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)