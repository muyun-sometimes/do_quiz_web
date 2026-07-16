# 📚 智能刷题工具

一个基于 Flask + 原生 JavaScript 构建的**全功能 Web 刷题平台**，支持选择题、判断题、填空题三种题型，内置错题本、标记本、AI 智能解析与对话、题库导入（Word/PDF/.doc）等功能，并支持 PWA 离线使用和内网穿透远程访问。

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-2.3.2-green.svg)](https://flask.palletsprojects.com/)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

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
- **标记本**：手动标记存疑题目，集中复习。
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
- **打乱顺序**：每一次刷题题目顺序和题目选项顺序都会不同

### 📱 用户体验
- **PWA 支持**：添加到手机主屏幕，全屏无地址栏，类原生体验。
- **移动端适配**：响应式设计，手机、平板、电脑均可流畅使用。
- **内网穿透**：配合 ngrok 一键生成公网地址，远程访问。

---
### 📖 从下载到使用——完整操作指南
## 🎯 适用人群
本指南适用于普通用户，无需编程经验，只需按照步骤操作即可在自己的电脑上搭建并使用刷题工具。

### 📦 第一步：下载项目代码
## 方法一：从 GitHub 下载（推荐）
打开浏览器，访问项目的 GitHub 仓库地址（例如 https://github.com/muyun-sometimes/do_quiz_web.git）。

点击绿色的 “Code” 按钮。

选择 “Download ZIP”，下载整个项目的压缩包。

解压到任意位置（例如桌面或 D:\ 盘），记住解压后的文件夹路径。

## 方法二：使用 Git 命令（适合熟悉命令行的用户）
bash

https://github.com/muyun-sometimes/do_quiz_web.git

cd quiz_web
### 🐍 第二步：安装 Python 环境
检查是否已安装 Python
按 Win + R，输入 cmd，回车打开命令提示符。

输入以下命令并回车：

bash

python --version

如果显示 Python 3.10.x 或 Python 3.11.x 或 Python 3.12.x，说明已安装，可以继续下一步。

如果提示 'python' 不是内部或外部命令，则说明未安装。

安装 Python

访问 Python 官网：https://www.python.org/downloads/

点击 Download Python 3.12.x（推荐 3.10、3.11 或 3.12）。

下载完成后，双击安装包。

务必勾选 Add Python to PATH（添加到环境变量）。

点击 Install Now，等待安装完成。

安装完成后，重启命令提示符，再次输入 python --version 验证。

### 📦 第三步：安装项目依赖
## 3.1 进入项目目录
在命令提示符中，切换到刚才解压的项目文件夹。例如，如果解压到桌面：

bash

cd C:\Users\你的用户名\Desktop\quiz_web

## 3.2 安装依赖
在项目目录下执行：

bash

pip install -r requirements.txt

如果提示 pip 命令未找到，尝试使用：

bash

python -m pip install -r requirements.txt

依赖安装完成后，你会看到类似 Successfully installed Flask-2.3.2 ... 的提示。

⚠️ 如果安装过程中出现红色报错，通常是网络问题，可以换用国内镜像源：

bash

pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

### 📄 第四步：准备题库文件
在项目根目录下，你需要有一个 questions.json 文件（存放所有题目数据）。

如果已有题库文件
直接将 questions.json 复制到项目根目录即可。

如果没有题库文件
你可以使用项目提供的示例文件（如果有 questions.example.json），重命名为 questions.json：

bash
ren questions.example.json questions.json
或者导入一个 Word/PDF 题库文件（详见“导入题库”部分）。

### ⚙️ 第五步：配置 AI 功能（可选）
如果你希望使用 AI 解析功能，需要配置 API Key。

在项目根目录创建 config.json 文件。

用记事本打开，粘贴以下内容：
```
json
{
    "deepseek_api_key": "your-api-key-here",
    "ai_enabled": true,
    "model": "deepseek-chat",
    "api_base": "https://api.deepseek.com/v1/chat/completions"
}
```
将 your-api-key-here 替换为你的 DeepSeek API Key（可在 DeepSeek 平台 获取）。

如果不使用 AI 功能，将 "ai_enabled": true 改为 false，或者不创建此文件。

### 🚀 第六步：启动网站
在项目目录下，执行：

bash
python app.py
如果一切正常，你会看到类似输出：

text
加载了 377 道题
选择题: 193 道
判断题: 89 道
填空题: 95 道
 * Running on http://127.0.0.1:5000
 * Running on http://192.168.x.x:5000
此时 Flask 服务已启动。

### 🌐 第七步：访问刷题工具
方式一：在本机访问
打开浏览器，输入：

text
http://127.0.0.1:5000
方式二：在局域网内（同一 Wi-Fi）访问
在终端输出的地址中，找到 http://192.168.x.x:5000（例如 http://192.168.1.100:5000）。

在同一 Wi-Fi 下的手机、平板或另一台电脑的浏览器中，输入该地址即可访问。

💡 注意：127.0.0.1 只能在本机访问，其他设备需要用局域网 IP 地址。

### 🛑 第八步：关闭服务
在运行 python app.py 的命令提示符窗口中，按 Ctrl + C 即可停止 Flask 服务。

### ❗ 常见问题排查
```
问题	解决方法
pip install 报错	使用 python -m pip install -r requirements.txt，或换用清华镜像源
python 命令未找到	Python 未安装或未添加到 PATH，重新安装并勾选“Add Python to PATH”
ModuleNotFoundError: No module named 'flask'	依赖未安装成功，重新执行 pip install -r requirements.txt
端口 5000 被占用	在 app.py 中修改 port=5000 为其他端口（如 port=5001）
浏览器打不开 127.0.0.1:5000	检查终端是否正在运行；检查防火墙是否拦截了 Python
手机无法访问局域网 IP	确保手机和电脑在同一 Wi-Fi；检查 Windows 防火墙需放行端口 5000
加载题库失败（0 道题）	检查 questions.json 是否存在且格式正确；浏览器缓存可清除
.doc 文件导入失败	需要安装 Microsoft Office Word，或先将 .doc 另存为 .docx 再上传
AI 解析无响应	检查 config.json 中 API Key 是否正确；检查网络是否通畅
```

### 📌 总结
完成上述步骤后，你就成功在本地运行了一个功能完整的刷题工具。你可以：

在电脑上随时刷题

在手机上通过局域网访问

通过内网穿透（ngrok）让朋友远程访问

导入自己的题库，生成专属刷题系统

如果还有其他问题，欢迎提交 Issue 或联系作者。😊


### 📐 题库清洗规则

### 支持的文档格式

系统支持从以下格式文档中自动提取题目：

- `.docx`（Word 2007 及以上）
- `.doc`（Word 97-2003，需安装 Microsoft Office Word）
- `.pdf`（文本型 PDF，需包含可提取的文本）

---

### 题型自动识别

上传文档后，系统会根据内容特征自动识别题型：

| 识别规则 | 判定为 |
|----------|--------|
| 文本中包含 `A、` / `B、` / `C、` / `D、` 等选项标记 | **选择题** |
| 文本中包含大量“正确”或“错误”关键词 | **判断题** |
| 不满足以上条件，且题干中包含 `____`、`【】`、`（ ）` 等占位符 | **填空题** |

---

### 解析规则

#### 选择题解析规则

| 规则项 | 说明 |
|--------|------|
| **题号识别** | 以数字 + `、` 或 `.` 开头（如 `1、` 或 `1.`）识别新题目。 |
| **答案提取** | 从题干末尾提取括号中的大写字母（如 `（C）`）作为标准答案。 |
| **选项解析** | 识别以 `A、` / `B、` / `C、` / `D、` 开头的行作为选项。 |
| **容错处理** | 若题干为空，自动合并后续非选项行作为题干补充。 |
| **答案兜底** | 若题干末尾无答案，尝试在文档中查找“答案：X”格式的标注。 |

#### 判断题解析规则

| 规则项 | 说明 |
|--------|------|
| **题号识别** | 以数字 + `、` 或 `.` 开头。 |
| **答案提取** | 查找题目下方最近的“正确”或“错误”字样。 |
| **答案映射** | `正确` → `true`，`错误` → `false`。 |

#### 填空题解析规则

| 规则项 | 说明 |
|--------|------|
| **题号识别** | 以数字 + `、` 或 `.` 开头。 |
| **答案提取（优先级）** | 1. `**[答案]**`（加粗中括号）<br>2. `【答案】`（中文方括号）<br>3. 行末的 `（答案）` 格式 |
| **占位符替换** | 提取答案后，将原占位符替换为 `____`，以保持题目可读性。 |
| **回退机制** | 若题干内无答案，扫描后续行进行补充提取。 |

---

### 去重机制

导入题库时，系统会基于 **（题型 + 题干 + 选项）** 三个维度生成唯一指纹，与现有题库进行比对：

- ✅ **存在相同指纹** → 视为重复题目，自动跳过（`skipped` 计数 +1）
- ➕ **不存在相同指纹** → 视为新题目，追加入库（`added` 计数 +1）

> **注意**：选项顺序不同但内容相同，会被判定为**不同题目**（因为选项顺序也是题目特征的一部分）。

---

### 错误处理

| 错误场景 | 处理方式 |
|----------|----------|
| 文档无法提取文本 | 返回错误提示，建议检查文档格式 |
| 未能解析出有效题目 | 返回错误提示，建议检查文档是否符合格式规范 |
| `.doc` 转换失败 | 提示安装 Microsoft Office Word |
| PDF 无文本内容 | 返回错误提示，建议使用文本型 PDF |

---

### 导入后处理

1. 所有题目重新编号（`id` 从 1 开始递增）。
2. 全局题库变量 `all_questions` 自动更新，无需重启服务。
3. 前端自动清除缓存并刷新题库，立即生效。
   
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

git clone

https://github.com/muyun-sometimes/do_quiz_web.git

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
```
text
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
```
接口	方法	说明
/api/questions	GET	按题型获取题目列表
/api/submit	POST	提交答案，返回判题结果
/api/explain	POST	获取 AI 解析（异步生成）
/api/chat	POST	AI 对话（结合题目上下文）
/api/config	GET/POST	获取/更新 AI 配置
/api/upload_questions	POST	导入题库文件（支持 .docx/.pdf/.doc）
/api/version	GET	获取题库版本（文件修改时间）
```
### 🧩 如何贡献
欢迎提交 Issue 和 Pull Request！

Fork 本仓库

创建你的功能分支 (git checkout -b feature/AmazingFeature)

提交你的修改 (git commit -m 'Add some AmazingFeature')

推送到分支 (git push origin feature/AmazingFeature)

打开 Pull Request

### 📜 License
本项目采用 Apache 许可证，详情见 LICENSE 文件。

### 🙏 致谢
DeepSeek 提供 AI 解析能力

### ngrok 提供内网穿透服务

Font Awesome 部分图标参考

### 📧 联系方式
如有问题或建议，欢迎提交 Issue 或联系作者。

### ⭐ 如果觉得这个项目对你有帮助，请给一个 Star 支持一下！
