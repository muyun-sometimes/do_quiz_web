from flask import Flask, request, jsonify, render_template
import json
import os
import requests
import time
import re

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

# ---------- 加载题库 ----------
def load_questions():
    with open('questions.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
        return data.get('questions', [])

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

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=False)