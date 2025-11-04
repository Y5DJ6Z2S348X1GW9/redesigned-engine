/**
 * 主入口文件
 * 负责应用初始化、模块实例化和业务流程协调
 */

// 全局应用实例
let app = null;

/**
 * 应用类
 * 管理所有模块实例和业务流程
 */
class Application {
  constructor() {
    // 模块实例
    this.modules = {
      uiController: null,
      disguiseEngine: null,
      progressTracker: null,
      downloadManager: null,
      fileValidator: null,
      advancedOptions: null,
      batchProcessor: null,
      batchUIController: null,
      filePreview: null,
      historyManager: null,
      performanceMonitor: null
    };
    
    // 应用状态
    this.state = {
      initialized: false,
      processing: false,
      lastError: null
    };
    
    // 绑定方法到实例
    this.handleDisguiseStart = this.handleDisguiseStart.bind(this);
    this.handleGlobalError = this.handleGlobalError.bind(this);
    this.handleUnhandledRejection = this.handleUnhandledRejection.bind(this);
  }
  
  /**
   * 初始化应用
   * 实例化所有模块并设置事件监听
   */
  async init() {
    try {
      console.log('开始初始化应用...');
      
      // 实例化所有模块
      this._instantiateModules();
      
      // 初始化UI控制器
      const uiInitSuccess = this.modules.uiController.init();
      
      if (!uiInitSuccess) {
        throw new Error('UI控制器初始化失败');
      }
      
      // 初始化高级选项
      const optionsInitSuccess = this.modules.advancedOptions.init();
      
      if (!optionsInitSuccess) {
        console.warn('高级选项初始化失败，将使用默认选项');
      }
      
      // 初始化批量UI控制器
      const batchUIInitSuccess = this.modules.batchUIController.init();
      
      if (!batchUIInitSuccess) {
        console.warn('批量UI控制器初始化失败');
      }
      
      // 初始化文件预览
      const previewInitSuccess = this.modules.filePreview.init();
      
      if (!previewInitSuccess) {
        console.warn('文件预览初始化失败');
      }
      
      // 启动性能监控
      if (this.modules.performanceMonitor) {
        this.modules.performanceMonitor.start();
        this._setupPerformanceMonitor();
      }
      
      // 设置批量处理器回调
      this._setupBatchProcessor();
      
      // 设置进度跟踪器回调
      this._setupProgressTracker();
      
      // 注册事件监听器
      this._registerEventListeners();
      
      // 设置全局错误处理
      this._setupGlobalErrorHandling();
      
      // 标记为已初始化
      this.state.initialized = true;
      
      console.log('✓ 应用初始化成功');
      console.log('模块状态:', {
        uiController: !!this.modules.uiController,
        disguiseEngine: !!this.modules.disguiseEngine,
        progressTracker: !!this.modules.progressTracker,
        downloadManager: !!this.modules.downloadManager,
        fileValidator: !!this.modules.fileValidator,
        advancedOptions: !!this.modules.advancedOptions,
        batchProcessor: !!this.modules.batchProcessor,
        batchUIController: !!this.modules.batchUIController,
        filePreview: !!this.modules.filePreview,
        historyManager: !!this.modules.historyManager,
        performanceMonitor: !!this.modules.performanceMonitor
      });
      
      return true;
      
    } catch (error) {
      console.error('✗ 应用初始化失败:', error);
      this.state.lastError = error;
      
      // 显示初始化错误
      this._showInitializationError(error);
      
      return false;
    }
  }
  
  /**
   * 实例化所有模块
   * @private
   */
  _instantiateModules() {
    console.log('实例化模块...');
    
    // 实例化UI控制器
    this.modules.uiController = new UIController();
    
    // 实例化伪装引擎
    this.modules.disguiseEngine = new DisguiseEngine();
    
    // 实例化进度跟踪器
    this.modules.progressTracker = new ProgressTracker();
    
    // 实例化下载管理器
    this.modules.downloadManager = new DownloadManager();
    
    // 实例化文件验证器
    this.modules.fileValidator = new FileValidator();
    
    // 实例化高级选项管理器
    this.modules.advancedOptions = new AdvancedOptions();
    
    // 实例化批量处理器
    this.modules.batchProcessor = new BatchProcessor();
    
    // 实例化批量UI控制器
    this.modules.batchUIController = new BatchUIController(this.modules.batchProcessor);
    
    // 实例化文件预览
    this.modules.filePreview = new FilePreview();
    
    // 实例化历史管理器
    this.modules.historyManager = new HistoryManager();
    
    // 实例化性能监控器
    this.modules.performanceMonitor = new PerformanceMonitor();
    
    console.log('✓ 所有模块实例化完成');
  }
  
  /**
   * 设置进度跟踪器回调
   * @private
   */
  _setupProgressTracker() {
    const tracker = this.modules.progressTracker;
    const ui = this.modules.uiController;
    
    // 进度更新回调
    tracker.onUpdate((state) => {
      ui.showProgress(state.percentage, state.message);
    });
    
    // 完成回调
    tracker.onComplete((state) => {
      ui.showProgress(100, state.message);
    });
    
    // 错误回调
    tracker.onError((state) => {
      ui.showError(state.message);
    });
  }
  
  /**
   * 设置性能监控器回调
   * @private
   */
  _setupPerformanceMonitor() {
    const monitor = this.modules.performanceMonitor;
    
    // 内存警告回调
    monitor.onMemoryWarning((metrics) => {
      console.warn('内存使用警告:', metrics.memoryPercentageFormatted);
    });
    
    // 内存临界回调
    monitor.onMemoryCritical((metrics) => {
      console.error('内存使用临界:', metrics.memoryPercentageFormatted);
      
      // 显示警告给用户
      if (this.modules.uiController) {
        this.modules.uiController.showError('内存使用率过高，建议刷新页面或处理较小的文件', {
          suggestions: [
            '刷新页面释放内存',
            '关闭其他浏览器标签页',
            '使用较小的文件进行处理'
          ],
          showRetry: false
        });
      }
    });
    
    // 性能问题回调
    monitor.onPerformanceIssue((issue) => {
      console.warn('性能问题:', issue);
    });
  }
  
  /**
   * 设置批量处理器回调
   * @private
   */
  _setupBatchProcessor() {
    const batch = this.modules.batchProcessor;
    const batchUI = this.modules.batchUIController;
    
    // 进度回调
    batch.onProgress((current, total, item) => {
      batchUI.updateQueue();
      batchUI.updateStats();
      console.log(`批量处理进度: ${current}/${total} - ${item.sourceFile.name}`);
    });
    
    // 单文件完成回调
    batch.onFileComplete((item, result) => {
      batchUI.updateQueue();
      batchUI.updateStats();
      console.log(`文件处理完成: ${item.sourceFile.name}`);
    });
    
    // 批处理完成回调
    batch.onBatchComplete((batchResult) => {
      batchUI.updateQueue();
      batchUI.updateStats();
      console.log('批量处理完成:', batchResult);
      
      // 显示完成消息
      alert(`批量处理完成！\n成功: ${batchResult.completedFiles}\n失败: ${batchResult.failedFiles}`);
    });
    
    // 错误回调
    batch.onError((item, error) => {
      batchUI.updateQueue();
      batchUI.updateStats();
      console.error(`文件处理失败: ${item.sourceFile.name}`, error);
    });
  }
  
  /**
   * 注册事件监听器
   * @private
   */
  _registerEventListeners() {
    // 监听伪装开始事件（由UI控制器触发）
    document.addEventListener('disguise-start', this.handleDisguiseStart);
    
    // 监听批量处理开始事件
    document.addEventListener('batch-start', async () => {
      await this.handleBatchStart();
    });
    
    // 监听批量下载全部事件
    document.addEventListener('batch-download-all', async () => {
      await this.handleBatchDownloadAll();
    });
    
    // 监听批量下载单个文件事件
    document.addEventListener('batch-download-single', (e) => {
      this.handleBatchDownloadSingle(e.detail.id);
    });
    
    // 监听文件预览事件
    document.addEventListener('file-preview', (e) => {
      this.handleFilePreview(e.detail.result);
    });
    
    console.log('✓ 事件监听器注册完成');
  }
  
  /**
   * 设置全局错误处理
   * @private
   */
  _setupGlobalErrorHandling() {
    // 捕获未处理的错误
    window.addEventListener('error', this.handleGlobalError);
    
    // 捕获未处理的Promise拒绝
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
    
    console.log('✓ 全局错误处理已设置');
  }
  
  /**
   * 处理伪装开始事件
   * 主要业务流程入口
   * @param {CustomEvent} event - 自定义事件对象
   */
  async handleDisguiseStart(event) {
    // 防止重复处理
    if (this.state.processing) {
      console.warn('已有伪装操作正在进行中');
      return;
    }
    
    const { sourceFile, sourceFiles, coverImage } = event.detail;
    
    // 如果有多个源文件，使用批量处理
    if (sourceFiles && sourceFiles.length > 1) {
      this._handleMultipleFiles(sourceFiles, coverImage);
      return;
    }
    
    try {
      // 标记为处理中
      this.state.processing = true;
      
      // 执行伪装流程
      await this.processDisguise(sourceFile, coverImage);
      
    } catch (error) {
      console.error('伪装处理失败:', error);
      
      // 显示错误
      this.modules.uiController.showError(error, {
        showRetry: true
      });
      
      // 记录错误
      this.state.lastError = error;
      
    } finally {
      // 标记为处理完成
      this.state.processing = false;
    }
  }
  
  /**
   * 处理多个文件（批量模式）
   * @private
   * @param {Array<File>} sourceFiles - 源文件数组
   * @param {File} coverImage - 伪装图像
   */
  _handleMultipleFiles(sourceFiles, coverImage) {
    const batch = this.modules.batchProcessor;
    const batchUI = this.modules.batchUIController;
    const options = this.modules.advancedOptions.getDisguiseOptions();
    
    // 清空现有队列
    batch.clearQueue();
    
    // 添加文件到队列
    batch.addMultipleToQueue(sourceFiles, coverImage, options);
    
    // 显示批量处理UI
    batchUI.show();
    batchUI.updateQueue();
    batchUI.updateStats();
    
    console.log(`已添加 ${sourceFiles.length} 个文件到批量处理队列`);
  }
  
  /**
   * 处理伪装流程
   * @param {File} sourceFile - 源文件
   * @param {File} coverImage - 伪装图像
   */
  async processDisguise(sourceFile, coverImage) {
    const tracker = this.modules.progressTracker;
    const engine = this.modules.disguiseEngine;
    const ui = this.modules.uiController;
    
    // 定义处理步骤
    const STEPS = {
      VALIDATE: 1,
      READ_FILES: 2,
      DISGUISE: 3,
      VALIDATE_RESULT: 4,
      PREPARE_DOWNLOAD: 5
    };
    
    const totalSteps = Object.keys(STEPS).length;
    
    try {
      // 开始进度跟踪
      tracker.start(totalSteps, '开始处理...');
      
      // 步骤1: 验证文件
      tracker.update(STEPS.VALIDATE, '验证文件类型...');
      await this._validateFiles(sourceFile, coverImage);
      
      // 步骤2: 读取文件信息
      tracker.update(STEPS.READ_FILES, '读取文件信息...');
      const fileInfo = this._getFilesInfo(sourceFile, coverImage);
      console.log('文件信息:', fileInfo);
      
      // 步骤3: 执行伪装操作（使用回退机制）
      tracker.update(STEPS.DISGUISE, '正在伪装文件...');
      
      // 获取高级选项
      const disguiseOptions = this.modules.advancedOptions.getDisguiseOptions();
      
      const result = await engine.disguiseWithFallback(sourceFile, coverImage, disguiseOptions);
      
      console.log('伪装成功:', {
        method: result.method,
        originalSize: result.originalSize,
        disguisedSize: result.disguisedSize,
        processingTime: result.processingTime
      });
      
      // 步骤4: 验证伪装结果
      tracker.update(STEPS.VALIDATE_RESULT, '验证伪装结果...');
      await this._validateResult(result);
      
      // 步骤5: 准备下载
      tracker.update(STEPS.PREPARE_DOWNLOAD, '准备下载...');
      
      // 完成进度
      tracker.complete('伪装完成！');
      
      // 显示结果
      ui.showResult(result);
      
      // 添加到历史记录
      if (this.modules.historyManager) {
        this.modules.historyManager.addToHistory(result);
      }
      
      // 记录处理时间到性能监控
      if (this.modules.performanceMonitor && result.processingTime) {
        this.modules.performanceMonitor.recordProcessingTime(result.processingTime);
      }
      
      console.log('✓ 伪装流程完成');
      
    } catch (error) {
      // 记录错误
      tracker.error('处理失败');
      
      // 重新抛出错误，由上层处理
      throw error;
    }
  }
  
  /**
   * 验证文件
   * @private
   * @param {File} sourceFile - 源文件
   * @param {File} coverImage - 伪装图像
   */
  async _validateFiles(sourceFile, coverImage) {
    const validator = this.modules.fileValidator;
    
    // 验证源文件
    const sourceValidation = validator.validateFileType(sourceFile, 'source');
    if (!sourceValidation.valid) {
      throw new Error(`源文件验证失败: ${sourceValidation.message}`);
    }
    
    // 验证伪装图像
    const coverValidation = validator.validateFileType(coverImage, 'cover');
    if (!coverValidation.valid) {
      throw new Error(`伪装图像验证失败: ${coverValidation.message}`);
    }
    
    console.log('✓ 文件验证通过');
  }
  
  /**
   * 获取文件信息
   * @private
   * @param {File} sourceFile - 源文件
   * @param {File} coverImage - 伪装图像
   * @returns {Object} 文件信息对象
   */
  _getFilesInfo(sourceFile, coverImage) {
    return {
      source: {
        name: sourceFile.name,
        size: sourceFile.size,
        type: sourceFile.type
      },
      cover: {
        name: coverImage.name,
        size: coverImage.size,
        type: coverImage.type
      }
    };
  }
  
  /**
   * 验证伪装结果
   * @private
   * @param {Object} result - 伪装结果对象
   */
  async _validateResult(result) {
    const engine = this.modules.disguiseEngine;
    
    // 验证伪装文件
    const validation = await engine.validateDisguisedFile(
      result.blob,
      {
        sourceSize: result.originalSize,
        imageSize: result.imageSize,
        imageFormat: result.imageInfo.extension
      }
    );
    
    if (!validation.valid) {
      console.warn('伪装文件验证警告:', validation.errors);
      
      // 如果有严重错误，抛出异常
      if (validation.errors.length > 0) {
        throw new Error(`伪装文件验证失败: ${validation.errors.join(', ')}`);
      }
    }
    
    // 如果有警告，记录但不阻止流程
    if (validation.warnings && validation.warnings.length > 0) {
      console.warn('伪装文件验证警告:', validation.warnings);
    }
    
    console.log('✓ 伪装结果验证通过');
  }
  
  /**
   * 处理全局错误
   * @param {ErrorEvent} event - 错误事件
   */
  handleGlobalError(event) {
    console.error('全局错误:', event.error || event.message);
    
    // 记录错误
    if (typeof logError === 'function') {
      logError('Global', event.error || event.message, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    }
    
    // 如果应用已初始化且不在处理中，显示错误
    if (this.state.initialized && !this.state.processing) {
      this._showGracefulError('发生意外错误，请刷新页面重试');
    }
    
    // 阻止默认错误处理
    event.preventDefault();
  }
  
  /**
   * 处理未处理的Promise拒绝
   * @param {PromiseRejectionEvent} event - Promise拒绝事件
   */
  handleUnhandledRejection(event) {
    console.error('未处理的Promise拒绝:', event.reason);
    
    // 记录错误
    if (typeof logError === 'function') {
      logError('UnhandledRejection', event.reason);
    }
    
    // 如果应用已初始化且不在处理中，显示错误
    if (this.state.initialized && !this.state.processing) {
      const errorMessage = event.reason?.message || event.reason || '发生未知错误';
      this._showGracefulError(errorMessage);
    }
    
    // 阻止默认错误处理
    event.preventDefault();
  }
  
  /**
   * 显示优雅的错误信息
   * @private
   * @param {string} message - 错误消息
   */
  _showGracefulError(message) {
    if (this.modules.uiController) {
      this.modules.uiController.showError(message, {
        suggestions: [
          '刷新页面后重试',
          '检查浏览器控制台获取更多信息',
          '确保使用最新版本的Chrome、Firefox或Edge浏览器'
        ],
        showRetry: false
      });
    } else {
      // 如果UI控制器不可用，使用alert
      alert(`错误: ${message}\n\n请刷新页面重试。`);
    }
  }
  
  /**
   * 显示初始化错误
   * @private
   * @param {Error} error - 错误对象
   */
  _showInitializationError(error) {
    const errorMessage = `应用初始化失败: ${error.message}`;
    
    // 尝试在页面上显示错误
    const body = document.body;
    if (body) {
      const errorDiv = document.createElement('div');
      errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #f8d7da;
        color: #721c24;
        padding: 20px;
        border: 1px solid #f5c6cb;
        border-radius: 8px;
        max-width: 500px;
        text-align: center;
        z-index: 10000;
        font-family: sans-serif;
      `;
      
      errorDiv.innerHTML = `
        <h3 style="margin-top: 0;">初始化失败</h3>
        <p>${errorMessage}</p>
        <p style="font-size: 14px; margin-top: 15px;">
          请刷新页面重试，或检查浏览器控制台获取更多信息。
        </p>
        <button onclick="location.reload()" style="
          margin-top: 15px;
          padding: 10px 20px;
          background: #721c24;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        ">刷新页面</button>
      `;
      
      body.appendChild(errorDiv);
    } else {
      // 如果body不可用，使用alert
      alert(errorMessage + '\n\n请刷新页面重试。');
    }
  }
  
  /**
   * 处理批量处理开始
   */
  async handleBatchStart() {
    if (this.state.processing) {
      console.warn('已有操作正在进行中');
      return;
    }
    
    try {
      this.state.processing = true;
      
      const engine = this.modules.disguiseEngine;
      const batch = this.modules.batchProcessor;
      
      await batch.start(engine);
      
    } catch (error) {
      console.error('批量处理失败:', error);
      alert(`批量处理失败: ${error.message}`);
    } finally {
      this.state.processing = false;
    }
  }
  
  /**
   * 处理批量下载全部
   */
  async handleBatchDownloadAll() {
    try {
      const batch = this.modules.batchProcessor;
      const downloadManager = this.modules.downloadManager;
      
      await batch.downloadAll(downloadManager);
      
    } catch (error) {
      console.error('批量下载失败:', error);
      alert(`批量下载失败: ${error.message}`);
    }
  }
  
  /**
   * 处理批量下载单个文件
   * @param {string} id - 队列项ID
   */
  handleBatchDownloadSingle(id) {
    try {
      const batch = this.modules.batchProcessor;
      const queue = batch.getQueue();
      const item = queue.find(i => i.id === id);
      
      if (!item || !item.result) {
        console.warn('未找到文件或文件未完成');
        return;
      }
      
      const downloadManager = this.modules.downloadManager;
      downloadManager.download(item.result.blob, item.result.filename);
      
    } catch (error) {
      console.error('下载失败:', error);
      alert(`下载失败: ${error.message}`);
    }
  }
  
  /**
   * 处理文件预览
   * @param {Object} result - 伪装结果对象
   */
  handleFilePreview(result) {
    try {
      const preview = this.modules.filePreview;
      preview.previewDisguisedFile(result);
    } catch (error) {
      console.error('预览失败:', error);
      alert(`预览失败: ${error.message}`);
    }
  }
  
  /**
   * 销毁应用
   * 清理所有资源和事件监听器
   */
  destroy() {
    console.log('销毁应用...');
    
    // 移除事件监听器
    document.removeEventListener('disguise-start', this.handleDisguiseStart);
    window.removeEventListener('error', this.handleGlobalError);
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
    
    // 停止性能监控
    if (this.modules.performanceMonitor) {
      this.modules.performanceMonitor.stop();
    }
    
    // 销毁UI控制器
    if (this.modules.uiController) {
      this.modules.uiController.destroy();
    }
    
    // 重置进度跟踪器
    if (this.modules.progressTracker) {
      this.modules.progressTracker.reset();
    }
    
    // 清空模块引用
    this.modules = {
      uiController: null,
      disguiseEngine: null,
      progressTracker: null,
      downloadManager: null,
      fileValidator: null,
      advancedOptions: null,
      batchProcessor: null,
      batchUIController: null,
      filePreview: null,
      historyManager: null,
      performanceMonitor: null
    };
    
    // 重置状态
    this.state = {
      initialized: false,
      processing: false,
      lastError: null
    };
    
    console.log('✓ 应用已销毁');
  }
}

/**
 * 应用入口函数
 * 在DOM加载完成后初始化应用
 */
function initializeApp() {
  console.log('='.repeat(50));
  console.log('文件伪装网站 - File Disguising Website');
  console.log('='.repeat(50));
  
  // 创建应用实例
  app = new Application();
  
  // 初始化应用
  app.init().then(success => {
    if (success) {
      console.log('应用已就绪，等待用户操作...');
    } else {
      console.error('应用初始化失败，请检查错误信息');
    }
  }).catch(error => {
    console.error('应用初始化异常:', error);
  });
}

// 监听DOM加载完成事件
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  // DOM已经加载完成，直接初始化
  initializeApp();
}

// 导出应用实例（用于调试）
if (typeof window !== 'undefined') {
  window.app = app;
}

// 导出模块（用于测试）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Application, initializeApp };
}
