import json

try:
    with open('questions.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    print(f"✅ 成功读取！共 {len(data['questions'])} 道题")
    print(f"   选择题: {len([q for q in data['questions'] if q['type'] == 'choice'])} 道")
    print(f"   判断题: {len([q for q in data['questions'] if q['type'] == 'judge'])} 道")
    print(f"   填空题: {len([q for q in data['questions'] if q['type'] == 'fill'])} 道")
except FileNotFoundError:
    print("❌ 错误：找不到 questions.json 文件，请确认文件在 quiz_web 目录下")
except json.JSONDecodeError as e:
    print(f"❌ 错误：JSON 格式有问题 - {e}")
except KeyError:
    print("❌ 错误：JSON 中缺少 'questions' 键，请检查文件结构")