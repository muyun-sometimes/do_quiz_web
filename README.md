# 📚 智能刷题工具

一个基于 Flask + 原生 JavaScript 构建的**全功能 Web 刷题平台**，支持选择题、判断题、填空题三种题型，内置错题本、标记本、AI 智能解析与对话、题库导入（Word/PDF/.doc）等功能，并支持 PWA 离线使用和内网穿透远程访问。

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-2.3.2-green.svg)](https://flask.palletsprojects.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## ✨ 功能特性

### 📝 刷题核心
- **三种题型**：选择题、判断题、填空题，完整支持。
- **智能判题**：提交答案后即时反馈正误，并显示详细解析（支持 AI 生成）。
- **答题卡**：彩色标识题号（绿=正确，红=错误，灰=未答，黄=当前，紫=错题标记，蓝=标记本），点击快速跳转。
- **进度持久化**：自动保存答题进度，刷新或关闭页面后恢复。
- **键盘快捷键**：`Enter` 下一题，`←`/`→` 切换题目，数字 `1-4` 快速选择选项。

### 📕 错题本与标记本
- **自动收录错题**：答错后自动加入错题本，可手动取消标记。
- **标记本（原疑惑本）**：手动标记存疑题目，集中复习。
- **分类筛选**：错题本内可按“全部/选择题/判断题/填空题”筛选查看。
- **独立进度**：错题本和标记本各自保存答题进度，互不干扰。

### 🤖 AI 智能解析与对话
- **AI 解析**：提交答案后，若题目无解析，自动调用 DeepSeek API 生成结构化解析（含正确答案、选项分析、考点总结）。
- **AI 对话**：每题下方独立对话区，可针对题目自由提问，AI 结合上下文回答。
- **对话历史保存**：每个题目的对话记录独立存储，切换题目后恢复。

### 📂 题库管理
- **导入题库**：支持上传 `.docx`、`.pdf`、`.doc` 文件，自动识别题型并清洗题目。
- **智能去重**：导入时自动检测并跳过重复题目（基于题型 + 题干 + 选项）。
- **动态更新**：导入后自动刷新题库，无需重启服务。

### 📱 用户体验
- **PWA 支持**：添加到手机主屏幕，全屏无地址栏，类原生体验。
- **移动端适配**：响应式设计，手机、平板、电脑均可流畅使用。
- **内网穿透**：配合 ngrok 一键生成公网地址，远程访问。

---

## 🛠️ 技术栈

| 模块 | 技术 |
|------|------|
| 后端 | Python 3.10+ / Flask 2.3.2 |
| 前端 | HTML5 / CSS3 / 原生 JavaScript（无框架） |
| 数据存储 | `questions.json` + `localStorage` |
| AI 集成 | DeepSeek API |
| 文档解析 | `python-docx` / `pdfplumber` / `win32com` |
| 内网穿透 | ngrok |
| 离线缓存 | Service Worker (PWA) |

---

## 🚀 快速开始

### 1. 克隆项目
bash

git clone https://github.com/muyun-sometimes/quiz_web.git
cd quiz_web

### 2. 安装依赖
确保已安装 Python 3.10+，并执行：

bash
pip install -r requirements.txt
额外依赖：如需支持 .doc 文档导入，需安装 Microsoft Office Word（用于 COM 转换）。

### 3. 准备题库
将 questions.json 放置在项目根目录（格式参考 questions.example.json）。

### 4. 配置 AI（可选）
创建 config.json，内容如下：

json
{
    "deepseek_api_key": "your-api-key",
    "ai_enabled": true,
    "model": "deepseek-chat",
    "api_base": "https://api.deepseek.com/v1/chat/completions"
}
### 5. 启动服务
bash
python app.py
浏览器访问 http://127.0.0.1:5000 即可使用。
或者您实际在终端弹出的本地地址

### 📂 项目结构
```text
quiz_web/
├── app.py                    # Flask 后端主程序
├── questions.json            # 题库文件
├── config.json               # AI 配置文件
├── requirements.txt          # Python 依赖
├── templates/
│   └── index.html            # 前端主页面（单页应用）
└── static/
    ├── css/
    │   └── style.css         # 全局样式
    ├── js/
    │   ├── app.js            # 前端核心逻辑
    │   └── sw.js             # Service Worker（PWA）
    ├── icons/                # PWA 图标
    └── manifest.json         # PWA 清单
```

### 📡 API 接口
接口	方法	说明
/api/questions	GET	按题型获取题目列表
/api/submit	POST	提交答案，返回判题结果
/api/explain	POST	获取 AI 解析（异步生成）
/api/chat	POST	AI 对话（结合题目上下文）
/api/config	GET/POST	获取/更新 AI 配置
/api/upload_questions	POST	导入题库文件（支持 .docx/.pdf/.doc）
/api/version	GET	获取题库版本（文件修改时间）

### 🧩 如何贡献
欢迎提交 Issue 和 Pull Request！

Fork 本仓库

创建你的功能分支 (git checkout -b feature/AmazingFeature)

提交你的修改 (git commit -m 'Add some AmazingFeature')

推送到分支 (git push origin feature/AmazingFeature)

打开 Pull Request

### 📜 License
本项目采用 MIT 许可证，详情见 LICENSE 文件。

### 🙏 致谢
DeepSeek 提供 AI 解析能力

### ngrok 提供内网穿透服务

Font Awesome 部分图标参考

### 📧 联系方式
如有问题或建议，欢迎提交 Issue 或联系作者。

### ⭐ 如果觉得这个项目对你有帮助，请给一个 Star 支持一下！

## 📌 如何使用

1. 在项目根目录创建 `README.md` 文件。
2. 将上面的内容粘贴进去。
3. 替换其中的 `yourusername`、`your-email` 等占位信息。
4. 如果有 `LICENSE` 文件，确保存在；如果没有，可以添加 MIT 许可证。

---

## 🧪 可选：添加 `questions.example.json`

为了让用户了解题库格式，可以创建一个示例文件：

```json
{
  "questions": [
    {
      "id": 1,
      "type": "choice",
      "question": "Python 中定义函数的关键字是？",
      "options": ["def", "function", "define", "func"],
      "answer": "def",
      "correctText": "def",
      "explanation": "Python 使用 def 关键字定义函数。"
    },
    {
      "id": 2,
      "type": "judge",
      "question": "Python 是解释型语言。",
      "answer": "A",
      "correctText": "正确",
      "explanation": "Python 代码逐行解释执行。"
    }
  ]
}
