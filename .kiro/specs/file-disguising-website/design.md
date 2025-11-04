# 设计文档

## 概述

文件伪装网站是一个纯前端Web应用程序，使用HTML5、CSS3和JavaScript实现。系统采用模块化架构，将功能分解为独立的JavaScript和CSS模块。核心功能是将压缩文件和视频文件伪装成图像文件，确保伪装后的文件在更改扩展名后能够正常工作。

### 核心设计原则

1. **客户端处理**: 所有文件操作在浏览器中完成，无文件大小限制
2. **多重伪装策略**: 实现多种伪装方法，自动回退确保成功率
3. **模块化架构**: JavaScript和CSS按功能分离，便于维护和扩展
4. **渐进式增强**: 优雅降级，支持不同浏览器能力
5. **用户体验优先**: 清晰的反馈、进度指示和错误处理

## 架构

### 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                    用户界面层 (UI Layer)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  文件上传区  │  │  操作控制区  │  │  结果显示区  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│                 业务逻辑层 (Business Logic)               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  文件处理器  │  │  伪装引擎    │  │  验证器      │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────┐
│                 核心服务层 (Core Services)                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  文件读取器  │  │  字节操作器  │  │  下载管理器  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 文件结构

```
file-disguising-website/
├── index.html                      # 主HTML文件
├── README.md                       # 项目文档
├── assets/                         # 资源目录
│   ├── images/                     # 图像资源
│   │   ├── logo.png
│   │   ├── icon-archive.png
│   │   ├── icon-video.png
│   │   ├── icon-image.png
│   │   └── icon-download.png
│   └── generate_images.py          # 图像生成脚本
├── css/                            # 样式模块
│   ├── base.css                    # 基础样式和重置
│   ├── layout.css                  # 布局样式
│   ├── components.css              # 组件样式
│   ├── upload-area.css             # 上传区域样式
│   ├── controls.css                # 控制按钮样式
│   ├── progress.css                # 进度指示器样式
│   ├── results.css                 # 结果显示样式
│   └── animations.css              # 动画效果
└── js/                             # JavaScript模块
    ├── main.js                     # 主入口和初始化
    ├── fileReader.js               # 文件读取模块
    ├── disguiseEngine.js           # 伪装引擎核心
    ├── disguiseMethods.js          # 伪装方法实现
    ├── byteOperations.js           # 字节操作工具
    ├── fileValidator.js            # 文件验证模块
    ├── downloadManager.js          # 下载管理模块
    ├── uiController.js             # UI控制器
    ├── progressTracker.js          # 进度跟踪器
    └── utils.js                    # 通用工具函数
```

## 组件和接口

### 1. 文件读取模块 (fileReader.js)

**职责**: 处理文件上传和读取操作

**接口**:
```javascript
class FileReader {
  // 读取文件为ArrayBuffer
  async readAsArrayBuffer(file)
  
  // 读取文件为DataURL
  async readAsDataURL(file)
  
  // 获取文件信息
  getFileInfo(file)
  
  // 验证文件类型
  validateFileType(file, allowedTypes)
}
```

### 2. 伪装引擎 (disguiseEngine.js)

**职责**: 协调伪装过程，管理多种伪装方法

**接口**:
```javascript
class DisguiseEngine {
  // 执行伪装操作
  async disguise(sourceFile, coverImage, options)
  
  // 尝试多种方法直到成功
  async disguiseWithFallback(sourceFile, coverImage)
  
  // 获取可用的伪装方法
  getAvailableMethods()
  
  // 验证伪装结果
  async validateDisguisedFile(disguisedFile, originalFile)
}
```

### 3. 伪装方法模块 (disguiseMethods.js)

**职责**: 实现具体的伪装技术

**方法1 - 简单拼接法**:
- 将图像数据和源文件数据直接拼接
- 在图像EOF标记后添加源文件数据
- 适用于大多数图像格式（PNG、JPEG）

**方法2 - 偏移量注入法**:
- 在图像元数据中注入偏移量信息
- 使用图像注释字段存储源文件起始位置
- 提高兼容性和隐蔽性

**方法3 - 多段交织法**:
- 将源文件分段插入图像数据中
- 在图像末尾添加索引表
- 最大化图像完整性

**方法4 - ZIP注释法**:
- 利用ZIP格式的注释字段特性
- 将图像数据作为ZIP注释添加
- 专门针对ZIP格式优化

**接口**:
```javascript
class DisguiseMethods {
  // 方法1: 简单拼接
  async simpleConcat(imageBuffer, sourceBuffer)
  
  // 方法2: 偏移量注入
  async offsetInjection(imageBuffer, sourceBuffer)
  
  // 方法3: 多段交织
  async multiSegmentInterleave(imageBuffer, sourceBuffer)
  
  // 方法4: ZIP注释法
  async zipCommentMethod(imageBuffer, sourceBuffer)
  
  // 自动选择最佳方法
  async selectBestMethod(sourceFile, coverImage)
}
```

### 4. 字节操作模块 (byteOperations.js)

**职责**: 提供底层字节操作工具

**接口**:
```javascript
class ByteOperations {
  // 合并多个ArrayBuffer
  concatBuffers(buffers)
  
  // 在指定位置插入数据
  insertAt(buffer, data, offset)
  
  // 提取子缓冲区
  extractSubBuffer(buffer, start, length)
  
  // 查找字节序列
  findByteSequence(buffer, sequence)
  
  // 创建带标记的缓冲区
  createMarkedBuffer(imageBuffer, sourceBuffer, marker)
}
```

### 5. UI控制器 (uiController.js)

**职责**: 管理用户界面交互和状态

**接口**:
```javascript
class UIController {
  // 初始化UI事件监听
  init()
  
  // 更新上传区域状态
  updateUploadArea(fileType, file)
  
  // 显示进度
  showProgress(percentage, message)
  
  // 显示结果
  showResult(disguisedFile, method)
  
  // 显示错误
  showError(message)
  
  // 重置界面
  reset()
}
```

### 6. 进度跟踪器 (progressTracker.js)

**职责**: 跟踪和报告操作进度

**接口**:
```javascript
class ProgressTracker {
  // 开始跟踪
  start(totalSteps)
  
  // 更新进度
  update(currentStep, message)
  
  // 完成跟踪
  complete()
  
  // 获取进度百分比
  getPercentage()
}
```

### 7. 下载管理器 (downloadManager.js)

**职责**: 处理文件下载

**接口**:
```javascript
class DownloadManager {
  // 触发文件下载
  download(blob, filename)
  
  // 创建下载链接
  createDownloadLink(blob, filename)
  
  // 批量下载
  downloadMultiple(files)
}
```

## 数据模型

### FileInfo
```javascript
{
  name: string,           // 文件名
  size: number,           // 文件大小（字节）
  type: string,           // MIME类型
  extension: string,      // 文件扩展名
  lastModified: number    // 最后修改时间
}
```

### DisguiseResult
```javascript
{
  success: boolean,       // 是否成功
  blob: Blob,            // 伪装后的文件Blob
  method: string,        // 使用的伪装方法
  originalSize: number,  // 原始文件大小
  disguisedSize: number, // 伪装后文件大小
  timestamp: number,     // 操作时间戳
  metadata: object       // 额外元数据
}
```

### ProgressState
```javascript
{
  current: number,       // 当前步骤
  total: number,         // 总步骤数
  percentage: number,    // 百分比
  message: string,       // 当前消息
  status: string         // 状态: 'idle' | 'processing' | 'complete' | 'error'
}
```

## 伪装技术详细设计

### 方法1: 简单拼接法

**原理**: 
- PNG/JPEG图像有明确的结束标记（PNG: IEND chunk, JPEG: FFD9）
- 图像查看器读到结束标记后停止解析
- 在结束标记后追加的数据不影响图像显示
- 压缩/视频软件从文件头开始读取，可以找到完整数据

**实现步骤**:
1. 读取图像文件到ArrayBuffer
2. 读取源文件到ArrayBuffer
3. 查找图像结束标记位置
4. 在结束标记后直接拼接源文件数据
5. 添加分隔标记和元数据（可选）

**优点**: 简单、快速、兼容性好
**缺点**: 文件大小明显增加

### 方法2: 偏移量注入法

**原理**:
- 利用图像格式的注释/元数据字段
- 在图像中嵌入源文件的起始偏移量
- 提供更好的隐蔽性

**实现步骤**:
1. 读取图像和源文件
2. 在图像元数据中注入偏移量信息
3. 拼接图像和源文件数据
4. 添加校验和确保完整性

**优点**: 更隐蔽、可验证完整性
**缺点**: 需要解析图像格式

### 方法3: 多段交织法

**原理**:
- 将源文件分成多个段
- 在图像数据的非关键区域插入数据段
- 在文件末尾添加索引表

**实现步骤**:
1. 分析图像结构，找到可插入位置
2. 将源文件分段
3. 在安全位置插入数据段
4. 在文件末尾添加索引表和重建信息

**优点**: 最大化图像完整性
**缺点**: 复杂度高、处理时间长

### 方法4: ZIP注释法

**原理**:
- ZIP格式允许在文件末尾添加注释
- ZIP文件从末尾的中央目录开始解析
- 可以在文件开头添加任意数据

**实现步骤**:
1. 检测源文件是否为ZIP格式
2. 将图像数据添加到ZIP文件开头
3. 调整ZIP中央目录的偏移量
4. 确保ZIP结构完整性

**优点**: 专门优化ZIP格式
**缺点**: 仅适用于ZIP文件

### 回退策略

```
尝试顺序:
1. 检测文件类型，选择最优方法
2. 如果是ZIP -> 尝试方法4
3. 如果失败 -> 尝试方法1
4. 如果失败 -> 尝试方法2
5. 如果失败 -> 尝试方法3
6. 如果全部失败 -> 报告详细错误
```

## 错误处理

### 错误类型

1. **文件读取错误**
   - 文件损坏
   - 权限不足
   - 浏览器不支持

2. **伪装处理错误**
   - 内存不足
   - 格式不兼容
   - 数据损坏

3. **验证错误**
   - 完整性校验失败
   - 格式验证失败

### 错误处理策略

```javascript
try {
  // 尝试主要方法
  result = await primaryMethod()
} catch (error) {
  // 记录错误
  logError(error)
  
  // 尝试备用方法
  try {
    result = await fallbackMethod()
  } catch (fallbackError) {
    // 显示用户友好的错误信息
    showUserError(fallbackError)
    
    // 提供解决建议
    provideSuggestions(fallbackError)
  }
}
```

## 测试策略

### 单元测试重点

1. **字节操作测试**
   - 缓冲区合并正确性
   - 数据插入准确性
   - 边界条件处理

2. **伪装方法测试**
   - 每种方法的独立测试
   - 不同文件格式的兼容性
   - 大文件处理能力

3. **文件验证测试**
   - 完整性校验
   - 格式验证
   - 错误检测

### 集成测试重点

1. **端到端流程**
   - 上传 -> 伪装 -> 下载 -> 验证
   - 多种文件格式组合
   - 不同文件大小

2. **回退机制**
   - 方法失败时的自动切换
   - 错误恢复能力

3. **用户界面**
   - 交互流程完整性
   - 进度显示准确性
   - 错误提示清晰性

### 浏览器兼容性测试

- Chrome/Edge (Chromium)
- Firefox
- Safari
- 移动浏览器

## UI/UX设计

### 设计风格

- **色彩方案**: 
  - 主色: #4A90E2 (专业蓝)
  - 辅色: #50C878 (成功绿)
  - 警告: #F5A623 (警告橙)
  - 错误: #E74C3C (错误红)
  - 背景: #F8F9FA (浅灰)
  - 文字: #2C3E50 (深灰)

- **字体**: 
  - 主字体: "Microsoft YaHei", "PingFang SC", sans-serif
  - 代码字体: "Consolas", "Monaco", monospace

- **间距系统**: 8px基准网格

### 布局设计

```
┌─────────────────────────────────────────────────────────┐
│                         顶部栏                           │
│                    Logo + 标题                           │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                       上传区域                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  源文件上传  │  │  伪装图像上传│  │  文件信息    │  │
│  │  (拖放区域)  │  │  (拖放区域)  │  │  (显示区域)  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                       控制区域                           │
│              [开始伪装] [重置] [高级选项]                │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                       进度区域                           │
│              ████████████░░░░░░░░ 60%                   │
│                  正在处理文件...                         │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                       结果区域                           │
│              伪装成功！使用方法: 简单拼接法              │
│              [下载伪装文件] [查看详情]                   │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│                       使用说明                           │
│              如何使用伪装文件 + 技术说明                 │
└─────────────────────────────────────────────────────────┘
```

### 交互设计

1. **拖放上传**
   - 拖入时高亮显示
   - 放下时显示加载动画
   - 支持点击选择文件

2. **进度反馈**
   - 实时进度条
   - 当前步骤说明
   - 预计剩余时间

3. **结果展示**
   - 成功动画
   - 文件信息卡片
   - 一键下载按钮

4. **错误提示**
   - 清晰的错误信息
   - 解决建议
   - 重试选项

### 响应式设计

- **桌面端** (>1024px): 三列布局
- **平板端** (768px-1024px): 两列布局
- **移动端** (<768px): 单列堆叠布局

## 性能优化

### 大文件处理

1. **分块读取**: 使用FileReader分块读取大文件
2. **Web Workers**: 在后台线程处理字节操作
3. **流式处理**: 避免一次性加载整个文件到内存
4. **进度报告**: 定期更新进度，避免UI冻结

### 内存管理

1. **及时释放**: 处理完成后释放ArrayBuffer
2. **对象池**: 复用临时对象
3. **垃圾回收**: 主动触发垃圾回收（在适当时机）

### 代码优化

1. **模块懒加载**: 按需加载JavaScript模块
2. **CSS优化**: 使用CSS变量，减少重复
3. **资源压缩**: 压缩JavaScript和CSS文件

## 安全考虑

### 客户端安全

1. **文件类型验证**: 验证文件MIME类型和扩展名
2. **大小检查**: 虽然无限制，但警告超大文件
3. **XSS防护**: 清理用户输入的文件名
4. **内存限制**: 监控内存使用，防止浏览器崩溃

### 隐私保护

1. **本地处理**: 所有操作在客户端完成
2. **无数据上传**: 不向服务器发送任何文件数据
3. **无追踪**: 不收集用户行为数据

## 扩展性设计

### 插件系统

预留插件接口，支持未来扩展:

```javascript
class PluginManager {
  // 注册新的伪装方法
  registerDisguiseMethod(name, method)
  
  // 注册文件格式处理器
  registerFormatHandler(format, handler)
  
  // 注册UI组件
  registerUIComponent(name, component)
}
```

### 未来功能

1. **批量处理**: 同时处理多个文件
2. **预设模板**: 保存常用配置
3. **文件预览**: 预览伪装效果
4. **高级选项**: 自定义伪装参数
5. **历史记录**: 记录处理历史
6. **云端同步**: 可选的云端存储（需要后端）

## 图像资源设计

### 需要生成的图像

1. **logo.png** (256x256)
   - 网站Logo
   - 使用渐变色和几何图形
   - 体现"伪装"概念

2. **icon-archive.png** (128x128)
   - 压缩文件图标
   - ZIP文件夹样式

3. **icon-video.png** (128x128)
   - 视频文件图标
   - 播放按钮样式

4. **icon-image.png** (128x128)
   - 图像文件图标
   - 图片框架样式

5. **icon-download.png** (64x64)
   - 下载按钮图标
   - 下载箭头样式

### Python生成脚本设计

使用PIL/Pillow库生成高质量图像:
- 支持透明背景
- 使用渐变和阴影效果
- 生成多种尺寸
- 优化文件大小

## 技术栈总结

- **前端框架**: 原生JavaScript (ES6+)
- **样式**: CSS3 (Grid, Flexbox, Animations)
- **文件处理**: File API, ArrayBuffer, Blob
- **图像生成**: Python + Pillow
- **开发工具**: VS Code
- **浏览器支持**: 现代浏览器 (Chrome 90+, Firefox 88+, Safari 14+)
