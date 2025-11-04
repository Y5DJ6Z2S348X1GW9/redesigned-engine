/**
 * UI控制器模块
 * 管理用户界面交互、状态更新和事件处理
 */

class UIController {
  constructor() {
    // DOM元素引用
    this.elements = {
      // 上传区域
      sourceFileArea: null,
      coverImageArea: null,
      sourceFileInput: null,
      coverImageInput: null,
      sourceFileInfo: null,
      coverImageInfo: null,
      
      // 控制按钮
      startButton: null,
      resetButton: null,
      
      // 进度区域
      progressContainer: null,
      progressBar: null,
      progressText: null,
      progressMessage: null,
      
      // 结果区域
      resultContainer: null,
      resultMessage: null,
      resultDetails: null,
      downloadButton: null,
      
      // 错误区域
      errorContainer: null,
      errorMessage: null,
      errorSuggestions: null,
      retryButton: null
    };
    
    // 状态管理
    this.state = {
      sourceFile: null,
      coverImage: null,
      isProcessing: false,
      lastResult: null,
      lastError: null
    };
    
    // 事件处理器引用（用于移除监听器）
    this.eventHandlers = new Map();
  }
  
  /**
   * 初始化UI控制器
   * 查找DOM元素并注册事件监听器
   */
  init() {
    try {
      // 查找DOM元素
      this._findElements();
      
      // 注册事件监听器
      this._registerEventListeners();
      
      // 初始化界面状态
      this._initializeUI();
      
      console.log('UI控制器初始化成功');
      
      return true;
    } catch (error) {
      console.error('UI控制器初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 查找并缓存DOM元素引用
   * @private
   */
  _findElements() {
    // 上传区域
    this.elements.sourceFileArea = document.getElementById('source-file-area');
    this.elements.coverImageArea = document.getElementById('cover-image-area');
    this.elements.sourceFileInput = document.getElementById('source-file-input');
    this.elements.coverImageInput = document.getElementById('cover-image-input');
    this.elements.sourceFileInfo = document.getElementById('source-file-info');
    this.elements.coverImageInfo = document.getElementById('cover-image-info');
    
    // 控制按钮
    this.elements.startButton = document.getElementById('start-button');
    this.elements.resetButton = document.getElementById('reset-button');
    
    // 进度区域
    this.elements.progressContainer = document.getElementById('progress-container');
    this.elements.progressBar = document.getElementById('progress-bar');
    this.elements.progressText = document.getElementById('progress-text');
    this.elements.progressMessage = document.getElementById('progress-message');
    
    // 结果区域
    this.elements.resultContainer = document.getElementById('result-container');
    this.elements.resultMessage = document.getElementById('result-message');
    this.elements.resultDetails = document.getElementById('result-details');
    this.elements.downloadButton = document.getElementById('download-button');
    
    // 错误区域
    this.elements.errorContainer = document.getElementById('error-container');
    this.elements.errorMessage = document.getElementById('error-message');
    this.elements.errorSuggestions = document.getElementById('error-suggestions');
    this.elements.retryButton = document.getElementById('retry-button');
  }
  
  /**
   * 注册所有事件监听器
   * @private
   */
  _registerEventListeners() {
    // 源文件上传区域事件
    if (this.elements.sourceFileArea) {
      this._registerDropZoneEvents(
        this.elements.sourceFileArea,
        this.elements.sourceFileInput,
        'source'
      );
    }
    
    // 伪装图像上传区域事件
    if (this.elements.coverImageArea) {
      this._registerDropZoneEvents(
        this.elements.coverImageArea,
        this.elements.coverImageInput,
        'cover'
      );
    }
    
    // 文件输入框变化事件
    if (this.elements.sourceFileInput) {
      const handler = (e) => this._handleFileSelect(e, 'source');
      this.elements.sourceFileInput.addEventListener('change', handler);
      this.eventHandlers.set('sourceFileInput-change', handler);
    }
    
    if (this.elements.coverImageInput) {
      const handler = (e) => this._handleFileSelect(e, 'cover');
      this.elements.coverImageInput.addEventListener('change', handler);
      this.eventHandlers.set('coverImageInput-change', handler);
    }
    
    // 控制按钮事件
    if (this.elements.startButton) {
      const handler = () => this._handleStartClick();
      this.elements.startButton.addEventListener('click', handler);
      this.eventHandlers.set('startButton-click', handler);
    }
    
    if (this.elements.resetButton) {
      const handler = () => this.reset();
      this.elements.resetButton.addEventListener('click', handler);
      this.eventHandlers.set('resetButton-click', handler);
    }
    
    // 重试按钮事件
    if (this.elements.retryButton) {
      const handler = () => this._handleRetryClick();
      this.elements.retryButton.addEventListener('click', handler);
      this.eventHandlers.set('retryButton-click', handler);
    }
  }
  
  /**
   * 为拖放区域注册事件
   * @private
   */
  _registerDropZoneEvents(dropZone, fileInput, type) {
    // 点击区域触发文件选择
    const clickHandler = () => {
      if (fileInput && !this.state.isProcessing) {
        fileInput.click();
      }
    };
    dropZone.addEventListener('click', clickHandler);
    this.eventHandlers.set(`${type}-dropZone-click`, clickHandler);
    
    // 拖放事件
    // 阻止默认行为
    const preventDefaults = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      const handler = preventDefaults;
      dropZone.addEventListener(eventName, handler);
      this.eventHandlers.set(`${type}-dropZone-${eventName}`, handler);
    });
    
    // 拖入时高亮
    const dragOverHandler = (e) => {
      preventDefaults(e);
      if (!this.state.isProcessing) {
        dropZone.classList.add('drag-over');
      }
    };
    dropZone.addEventListener('dragover', dragOverHandler);
    this.eventHandlers.set(`${type}-dropZone-dragover-highlight`, dragOverHandler);
    
    // 拖出时移除高亮
    const dragLeaveHandler = (e) => {
      preventDefaults(e);
      dropZone.classList.remove('drag-over');
    };
    dropZone.addEventListener('dragleave', dragLeaveHandler);
    this.eventHandlers.set(`${type}-dropZone-dragleave-highlight`, dragLeaveHandler);
    
    // 放下文件
    const dropHandler = (e) => {
      preventDefaults(e);
      dropZone.classList.remove('drag-over');
      
      if (this.state.isProcessing) {
        return;
      }
      
      const files = e.dataTransfer.files;
      
      if (files && files.length > 0) {
        const file = files[0];
        
        if (type === 'source') {
          this.state.sourceFile = file;
          this.updateUploadArea('source', file);
        } else if (type === 'cover') {
          this.state.coverImage = file;
          this.updateUploadArea('cover', file);
        }
        
        // 更新开始按钮状态
        this._updateStartButtonState();
      }
    };
    dropZone.addEventListener('drop', dropHandler);
    this.eventHandlers.set(`${type}-dropZone-drop-handler`, dropHandler);
  }
  
  /**
   * 初始化UI状态
   * @private
   */
  _initializeUI() {
    // 隐藏进度、结果和错误区域
    this._hideElement(this.elements.progressContainer);
    this._hideElement(this.elements.resultContainer);
    this._hideElement(this.elements.errorContainer);
    
    // 禁用开始按钮（需要两个文件才能启用）
    this._disableButton(this.elements.startButton);
  }
  
  /**
   * 处理文件选择
   * @private
   */
  _handleFileSelect(event, type) {
    const files = event.target.files;
    
    if (files && files.length > 0) {
      const file = files[0];
      
      if (type === 'source') {
        this.state.sourceFile = file;
        this.updateUploadArea('source', file);
      } else if (type === 'cover') {
        this.state.coverImage = file;
        this.updateUploadArea('cover', file);
      }
      
      // 更新开始按钮状态
      this._updateStartButtonState();
    }
  }
  
  /**
   * 处理开始按钮点击
   * @private
   */
  _handleStartClick() {
    // 触发自定义事件，由main.js处理实际的伪装逻辑
    const event = new CustomEvent('disguise-start', {
      detail: {
        sourceFile: this.state.sourceFile,
        coverImage: this.state.coverImage
      }
    });
    
    document.dispatchEvent(event);
  }
  
  /**
   * 处理重试按钮点击
   * @private
   */
  _handleRetryClick() {
    this._hideElement(this.elements.errorContainer);
    
    if (this.state.sourceFile && this.state.coverImage) {
      this._handleStartClick();
    }
  }
  
  /**
   * 更新开始按钮状态
   * @private
   */
  _updateStartButtonState() {
    if (this.state.sourceFile && this.state.coverImage && !this.state.isProcessing) {
      this._enableButton(this.elements.startButton);
    } else {
      this._disableButton(this.elements.startButton);
    }
  }
  
  /**
   * 启用按钮
   * @private
   */
  _enableButton(button) {
    if (button) {
      button.disabled = false;
      button.classList.remove('disabled');
    }
  }
  
  /**
   * 禁用按钮
   * @private
   */
  _disableButton(button) {
    if (button) {
      button.disabled = true;
      button.classList.add('disabled');
    }
  }
  
  /**
   * 显示元素
   * @private
   */
  _showElement(element) {
    if (element) {
      element.style.display = '';
      element.classList.remove('hidden');
      element.classList.add('visible');
    }
  }
  
  /**
   * 隐藏元素
   * @private
   */
  _hideElement(element) {
    if (element) {
      element.classList.remove('visible');
      element.classList.add('hidden');
    }
  }
  
  /**
   * 更新上传区域显示
   * @param {string} type - 文件类型 ('source' 或 'cover')
   * @param {File} file - 文件对象
   */
  updateUploadArea(type, file) {
    if (!file) {
      return;
    }
    
    let infoElement, dropZone;
    
    if (type === 'source') {
      infoElement = this.elements.sourceFileInfo;
      dropZone = this.elements.sourceFileArea;
    } else if (type === 'cover') {
      infoElement = this.elements.coverImageInfo;
      dropZone = this.elements.coverImageArea;
    } else {
      return;
    }
    
    if (!infoElement) {
      return;
    }
    
    // 格式化文件信息
    const fileName = file.name;
    const fileSize = formatFileSize ? formatFileSize(file.size) : `${file.size} bytes`;
    const fileType = file.type || '未知类型';
    
    // 更新信息显示
    infoElement.innerHTML = `
      <div class="file-info-item">
        <span class="file-info-label">文件名:</span>
        <span class="file-info-value">${this._escapeHtml(fileName)}</span>
      </div>
      <div class="file-info-item">
        <span class="file-info-label">大小:</span>
        <span class="file-info-value">${fileSize}</span>
      </div>
      <div class="file-info-item">
        <span class="file-info-label">类型:</span>
        <span class="file-info-value">${this._escapeHtml(fileType)}</span>
      </div>
    `;
    
    // 更新上传区域状态
    if (dropZone) {
      dropZone.classList.add('has-file');
      dropZone.classList.remove('empty');
    }
    
    // 显示信息元素
    this._showElement(infoElement);
  }
  
  /**
   * 清空上传区域
   * @param {string} type - 文件类型 ('source' 或 'cover')
   */
  clearUploadArea(type) {
    let infoElement, dropZone, fileInput;
    
    if (type === 'source') {
      infoElement = this.elements.sourceFileInfo;
      dropZone = this.elements.sourceFileArea;
      fileInput = this.elements.sourceFileInput;
      this.state.sourceFile = null;
    } else if (type === 'cover') {
      infoElement = this.elements.coverImageInfo;
      dropZone = this.elements.coverImageArea;
      fileInput = this.elements.coverImageInput;
      this.state.coverImage = null;
    } else {
      return;
    }
    
    // 清空文件输入
    if (fileInput) {
      fileInput.value = '';
    }
    
    // 清空信息显示
    if (infoElement) {
      infoElement.innerHTML = '';
      this._hideElement(infoElement);
    }
    
    // 更新上传区域状态
    if (dropZone) {
      dropZone.classList.remove('has-file');
      dropZone.classList.add('empty');
    }
  }
  
  /**
   * 显示进度
   * @param {number} percentage - 进度百分比 (0-100)
   * @param {string} message - 当前操作消息
   */
  showProgress(percentage, message = '') {
    // 确保百分比在有效范围内
    percentage = Math.max(0, Math.min(100, percentage));
    
    // 显示进度容器
    this._showElement(this.elements.progressContainer);
    
    // 隐藏结果和错误区域
    this._hideElement(this.elements.resultContainer);
    this._hideElement(this.elements.errorContainer);
    
    // 更新进度条
    if (this.elements.progressBar) {
      this.elements.progressBar.style.width = `${percentage}%`;
      this.elements.progressBar.setAttribute('aria-valuenow', percentage);
      
      // 添加动画类
      if (percentage < 100) {
        this.elements.progressBar.classList.add('animating');
      } else {
        this.elements.progressBar.classList.remove('animating');
      }
    }
    
    // 更新进度文本
    if (this.elements.progressText) {
      this.elements.progressText.textContent = `${Math.round(percentage)}%`;
    }
    
    // 更新进度消息
    if (this.elements.progressMessage && message) {
      this.elements.progressMessage.textContent = message;
    }
    
    // 更新处理状态
    this.state.isProcessing = percentage < 100;
    
    // 更新按钮状态
    if (this.state.isProcessing) {
      this._disableButton(this.elements.startButton);
      this._disableButton(this.elements.resetButton);
    } else {
      this._enableButton(this.elements.resetButton);
      this._updateStartButtonState();
    }
  }
  
  /**
   * 隐藏进度显示
   */
  hideProgress() {
    this._hideElement(this.elements.progressContainer);
    
    // 重置进度条
    if (this.elements.progressBar) {
      this.elements.progressBar.style.width = '0%';
      this.elements.progressBar.setAttribute('aria-valuenow', 0);
      this.elements.progressBar.classList.remove('animating');
    }
    
    // 清空文本
    if (this.elements.progressText) {
      this.elements.progressText.textContent = '0%';
    }
    
    if (this.elements.progressMessage) {
      this.elements.progressMessage.textContent = '';
    }
    
    // 更新处理状态
    this.state.isProcessing = false;
    this._updateStartButtonState();
    this._enableButton(this.elements.resetButton);
  }
  
  /**
   * 显示结果
   * @param {Object} result - 伪装结果对象
   * @param {Blob} result.blob - 伪装后的文件Blob
   * @param {string} result.filename - 伪装文件名
   * @param {string} result.method - 使用的伪装方法
   * @param {string} result.methodDisplayName - 方法显示名称
   * @param {number} result.originalSize - 原始文件大小
   * @param {number} result.disguisedSize - 伪装后文件大小
   */
  showResult(result) {
    if (!result) {
      return;
    }
    
    // 保存结果到状态
    this.state.lastResult = result;
    
    // 隐藏进度和错误区域
    this.hideProgress();
    this._hideElement(this.elements.errorContainer);
    
    // 显示结果容器
    this._showElement(this.elements.resultContainer);
    
    // 格式化文件大小
    const originalSize = formatFileSize ? formatFileSize(result.originalSize) : `${result.originalSize} bytes`;
    const disguisedSize = formatFileSize ? formatFileSize(result.disguisedSize) : `${result.disguisedSize} bytes`;
    
    // 计算大小增加
    const sizeIncrease = result.disguisedSize - result.originalSize;
    const sizeIncreaseStr = formatFileSize ? formatFileSize(sizeIncrease) : `${sizeIncrease} bytes`;
    
    // 更新成功消息
    if (this.elements.resultMessage) {
      const methodName = result.methodDisplayName || result.method || '未知方法';
      this.elements.resultMessage.innerHTML = `
        <div class="success-icon">✓</div>
        <div class="success-text">
          <h3>伪装成功！</h3>
          <p>使用方法: <strong>${this._escapeHtml(methodName)}</strong></p>
        </div>
      `;
    }
    
    // 更新详细信息
    if (this.elements.resultDetails) {
      this.elements.resultDetails.innerHTML = `
        <div class="result-detail-item">
          <span class="detail-label">原始文件大小:</span>
          <span class="detail-value">${originalSize}</span>
        </div>
        <div class="result-detail-item">
          <span class="detail-label">伪装后大小:</span>
          <span class="detail-value">${disguisedSize}</span>
        </div>
        <div class="result-detail-item">
          <span class="detail-label">增加大小:</span>
          <span class="detail-value">${sizeIncreaseStr}</span>
        </div>
        ${result.processingTime ? `
        <div class="result-detail-item">
          <span class="detail-label">处理时间:</span>
          <span class="detail-value">${result.processingTime}ms</span>
        </div>
        ` : ''}
      `;
    }
    
    // 设置预览按钮
    const previewButton = document.getElementById('previewBtn');
    if (previewButton && result.blob) {
      // 移除旧的点击事件
      const oldPreviewHandler = this.eventHandlers.get('previewButton-click');
      if (oldPreviewHandler) {
        previewButton.removeEventListener('click', oldPreviewHandler);
      }
      
      // 创建新的预览处理器
      const previewHandler = () => {
        const event = new CustomEvent('file-preview', {
          detail: { result: result }
        });
        document.dispatchEvent(event);
      };
      
      previewButton.addEventListener('click', previewHandler);
      this.eventHandlers.set('previewButton-click', previewHandler);
      
      // 启用预览按钮
      this._enableButton(previewButton);
      this._showElement(previewButton);
    }
    
    // 设置下载按钮
    if (this.elements.downloadButton && result.blob) {
      // 移除旧的点击事件
      const oldHandler = this.eventHandlers.get('downloadButton-click');
      if (oldHandler) {
        this.elements.downloadButton.removeEventListener('click', oldHandler);
      }
      
      // 创建新的下载处理器
      const downloadHandler = () => {
        this._downloadFile(result.blob, result.filename || 'disguised.png');
      };
      
      this.elements.downloadButton.addEventListener('click', downloadHandler);
      this.eventHandlers.set('downloadButton-click', downloadHandler);
      
      // 启用下载按钮
      this._enableButton(this.elements.downloadButton);
      this._showElement(this.elements.downloadButton);
    }
    
    // 添加成功动画
    if (this.elements.resultContainer) {
      this.elements.resultContainer.classList.add('fade-in');
      setTimeout(() => {
        this.elements.resultContainer.classList.remove('fade-in');
      }, 500);
    }
  }
  
  /**
   * 下载文件
   * @private
   */
  _downloadFile(blob, filename) {
    try {
      // 创建临时URL
      const url = URL.createObjectURL(blob);
      
      // 创建临时链接
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      
      // 添加到DOM并触发点击
      document.body.appendChild(link);
      link.click();
      
      // 清理
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 100);
      
      console.log(`文件下载已触发: ${filename}`);
    } catch (error) {
      console.error('下载文件失败:', error);
      this.showError('下载失败，请重试');
    }
  }
  
  /**
   * 显示错误
   * @param {string|Error} error - 错误消息或错误对象
   * @param {Object} options - 错误选项
   * @param {Array<string>} options.suggestions - 解决建议列表
   * @param {boolean} options.showRetry - 是否显示重试按钮
   */
  showError(error, options = {}) {
    // 保存错误到状态
    this.state.lastError = error;
    
    // 隐藏进度和结果区域
    this.hideProgress();
    this._hideElement(this.elements.resultContainer);
    
    // 显示错误容器
    this._showElement(this.elements.errorContainer);
    
    // 提取错误消息
    let errorMessage = '';
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else {
      errorMessage = '发生未知错误';
    }
    
    // 更新错误消息
    if (this.elements.errorMessage) {
      this.elements.errorMessage.innerHTML = `
        <div class="error-icon">✗</div>
        <div class="error-text">
          <h3>操作失败</h3>
          <p>${this._escapeHtml(errorMessage)}</p>
        </div>
      `;
    }
    
    // 生成解决建议
    const suggestions = options.suggestions || this._generateSuggestions(errorMessage);
    
    // 更新建议列表
    if (this.elements.errorSuggestions && suggestions.length > 0) {
      const suggestionItems = suggestions
        .map(s => `<li>${this._escapeHtml(s)}</li>`)
        .join('');
      
      this.elements.errorSuggestions.innerHTML = `
        <h4>解决建议:</h4>
        <ul class="suggestion-list">
          ${suggestionItems}
        </ul>
      `;
      
      this._showElement(this.elements.errorSuggestions);
    } else if (this.elements.errorSuggestions) {
      this._hideElement(this.elements.errorSuggestions);
    }
    
    // 显示/隐藏重试按钮
    if (this.elements.retryButton) {
      const showRetry = options.showRetry !== false && 
                       this.state.sourceFile && 
                       this.state.coverImage;
      
      if (showRetry) {
        this._showElement(this.elements.retryButton);
        this._enableButton(this.elements.retryButton);
      } else {
        this._hideElement(this.elements.retryButton);
      }
    }
    
    // 添加错误动画
    if (this.elements.errorContainer) {
      this.elements.errorContainer.classList.add('shake');
      setTimeout(() => {
        this.elements.errorContainer.classList.remove('shake');
      }, 500);
    }
    
    // 记录错误日志
    if (typeof logError === 'function') {
      logError('UIController', error, {
        sourceFile: this.state.sourceFile?.name,
        coverImage: this.state.coverImage?.name
      });
    }
  }
  
  /**
   * 生成错误解决建议
   * @private
   */
  _generateSuggestions(errorMessage) {
    const suggestions = [];
    const lowerMessage = errorMessage.toLowerCase();
    
    // 根据错误消息生成建议
    if (lowerMessage.includes('文件') && lowerMessage.includes('类型')) {
      suggestions.push('请确保源文件是压缩文件（ZIP、RAR、7Z等）或视频文件（MP4、AVI、MKV等）');
      suggestions.push('请确保伪装图像是有效的图像文件（PNG、JPEG、GIF等）');
    }
    
    if (lowerMessage.includes('大小') || lowerMessage.includes('内存')) {
      suggestions.push('文件可能太大，请尝试使用较小的文件');
      suggestions.push('关闭其他占用内存的程序后重试');
    }
    
    if (lowerMessage.includes('读取') || lowerMessage.includes('损坏')) {
      suggestions.push('文件可能已损坏，请尝试使用其他文件');
      suggestions.push('确保文件完整且未被其他程序占用');
    }
    
    if (lowerMessage.includes('方法') && lowerMessage.includes('失败')) {
      suggestions.push('尝试使用不同的伪装图像');
      suggestions.push('确保源文件和图像文件都是有效的');
    }
    
    if (lowerMessage.includes('浏览器') || lowerMessage.includes('不支持')) {
      suggestions.push('请使用最新版本的Chrome、Firefox或Edge浏览器');
      suggestions.push('确保浏览器已启用JavaScript');
    }
    
    // 通用建议
    if (suggestions.length === 0) {
      suggestions.push('请检查文件是否有效且未损坏');
      suggestions.push('尝试使用不同的文件组合');
      suggestions.push('刷新页面后重试');
    }
    
    return suggestions;
  }
  
  /**
   * 隐藏错误显示
   */
  hideError() {
    this._hideElement(this.elements.errorContainer);
    
    // 清空错误内容
    if (this.elements.errorMessage) {
      this.elements.errorMessage.innerHTML = '';
    }
    
    if (this.elements.errorSuggestions) {
      this.elements.errorSuggestions.innerHTML = '';
    }
  }
  
  /**
   * 重置界面到初始状态
   */
  reset() {
    // 清空文件状态
    this.state.sourceFile = null;
    this.state.coverImage = null;
    this.state.isProcessing = false;
    this.state.lastResult = null;
    this.state.lastError = null;
    
    // 清空上传区域
    this.clearUploadArea('source');
    this.clearUploadArea('cover');
    
    // 隐藏所有反馈区域
    this.hideProgress();
    this._hideElement(this.elements.resultContainer);
    this.hideError();
    
    // 清空结果内容
    if (this.elements.resultMessage) {
      this.elements.resultMessage.innerHTML = '';
    }
    
    if (this.elements.resultDetails) {
      this.elements.resultDetails.innerHTML = '';
    }
    
    // 重置按钮状态
    this._disableButton(this.elements.startButton);
    this._enableButton(this.elements.resetButton);
    
    // 移除下载按钮事件
    const downloadHandler = this.eventHandlers.get('downloadButton-click');
    if (downloadHandler && this.elements.downloadButton) {
      this.elements.downloadButton.removeEventListener('click', downloadHandler);
      this.eventHandlers.delete('downloadButton-click');
    }
    
    console.log('界面已重置');
  }
  
  /**
   * 转义HTML特殊字符
   * @private
   */
  _escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
  
  /**
   * 销毁UI控制器，移除所有事件监听器
   */
  destroy() {
    // 移除所有事件监听器
    for (const [key, handler] of this.eventHandlers) {
      const [elementKey, eventType] = key.split('-');
      const element = this.elements[elementKey];
      
      if (element && handler) {
        element.removeEventListener(eventType, handler);
      }
    }
    
    this.eventHandlers.clear();
    
    // 清空状态
    this.state = {
      sourceFile: null,
      coverImage: null,
      isProcessing: false,
      lastResult: null,
      lastError: null
    };
    
    console.log('UI控制器已销毁');
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = UIController;
}
