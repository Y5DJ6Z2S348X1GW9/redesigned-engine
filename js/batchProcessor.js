/**
 * 批量处理模块
 * 支持同时处理多个文件的伪装操作
 */

class BatchProcessor {
  constructor() {
    // 批处理队列
    this.queue = [];
    
    // 处理状态
    this.state = {
      isProcessing: false,
      currentIndex: 0,
      totalFiles: 0,
      completedFiles: 0,
      failedFiles: 0,
      results: []
    };
    
    // 配置
    this.config = {
      maxConcurrent: 1, // 同时处理的文件数（目前设为1，顺序处理）
      autoDownload: true // 完成后自动下载
    };
    
    // 回调函数
    this.callbacks = {
      onProgress: null,
      onFileComplete: null,
      onBatchComplete: null,
      onError: null
    };
  }
  
  /**
   * 添加文件到批处理队列
   * @param {File} sourceFile - 源文件
   * @param {File} coverImage - 伪装图像
   * @param {Object} options - 伪装选项
   */
  addToQueue(sourceFile, coverImage, options = {}) {
    const queueItem = {
      id: Date.now() + Math.random(),
      sourceFile: sourceFile,
      coverImage: coverImage,
      options: options,
      status: 'pending', // pending, processing, completed, failed
      result: null,
      error: null,
      startTime: null,
      endTime: null
    };
    
    this.queue.push(queueItem);
    this.state.totalFiles = this.queue.length;
    
    console.log(`文件已添加到队列: ${sourceFile.name}`);
    
    return queueItem.id;
  }
  
  /**
   * 批量添加多个文件
   * @param {Array<File>} sourceFiles - 源文件数组
   * @param {File} coverImage - 共用的伪装图像
   * @param {Object} options - 伪装选项
   */
  addMultipleToQueue(sourceFiles, coverImage, options = {}) {
    const ids = [];
    
    for (const sourceFile of sourceFiles) {
      const id = this.addToQueue(sourceFile, coverImage, options);
      ids.push(id);
    }
    
    console.log(`已添加 ${sourceFiles.length} 个文件到队列`);
    
    return ids;
  }
  
  /**
   * 开始批量处理
   * @param {DisguiseEngine} engine - 伪装引擎实例
   * @returns {Promise<Object>} 批处理结果
   */
  async start(engine) {
    if (this.state.isProcessing) {
      throw new Error('批处理已在进行中');
    }
    
    if (this.queue.length === 0) {
      throw new Error('队列为空，没有文件需要处理');
    }
    
    // 重置状态
    this.state.isProcessing = true;
    this.state.currentIndex = 0;
    this.state.completedFiles = 0;
    this.state.failedFiles = 0;
    this.state.results = [];
    
    const startTime = Date.now();
    
    console.log(`开始批量处理 ${this.queue.length} 个文件...`);
    
    try {
      // 顺序处理每个文件
      for (let i = 0; i < this.queue.length; i++) {
        this.state.currentIndex = i;
        const item = this.queue[i];
        
        // 更新状态为处理中
        item.status = 'processing';
        item.startTime = Date.now();
        
        // 触发进度回调
        this._triggerProgress(i + 1, this.queue.length, item);
        
        try {
          // 执行伪装操作
          const result = await engine.disguiseWithFallback(
            item.sourceFile,
            item.coverImage,
            item.options
          );
          
          // 标记为完成
          item.status = 'completed';
          item.result = result;
          item.endTime = Date.now();
          
          this.state.completedFiles++;
          this.state.results.push({
            id: item.id,
            success: true,
            result: result,
            sourceFileName: item.sourceFile.name
          });
          
          // 触发单文件完成回调
          this._triggerFileComplete(item, result);
          
          console.log(`✓ 文件处理完成 (${i + 1}/${this.queue.length}): ${item.sourceFile.name}`);
          
        } catch (error) {
          // 标记为失败
          item.status = 'failed';
          item.error = error;
          item.endTime = Date.now();
          
          this.state.failedFiles++;
          this.state.results.push({
            id: item.id,
            success: false,
            error: error.message,
            sourceFileName: item.sourceFile.name
          });
          
          // 触发错误回调
          this._triggerError(item, error);
          
          console.error(`✗ 文件处理失败 (${i + 1}/${this.queue.length}): ${item.sourceFile.name}`, error);
        }
      }
      
      // 批处理完成
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      
      const batchResult = {
        success: this.state.failedFiles === 0,
        totalFiles: this.queue.length,
        completedFiles: this.state.completedFiles,
        failedFiles: this.state.failedFiles,
        results: this.state.results,
        totalTime: totalTime
      };
      
      // 触发批处理完成回调
      this._triggerBatchComplete(batchResult);
      
      console.log(`批量处理完成: ${this.state.completedFiles}/${this.queue.length} 成功, ${this.state.failedFiles} 失败, 耗时 ${totalTime}ms`);
      
      return batchResult;
      
    } finally {
      this.state.isProcessing = false;
    }
  }
  
  /**
   * 停止批量处理
   */
  stop() {
    if (!this.state.isProcessing) {
      return;
    }
    
    this.state.isProcessing = false;
    console.log('批量处理已停止');
  }
  
  /**
   * 清空队列
   */
  clearQueue() {
    this.queue = [];
    this.state.totalFiles = 0;
    this.state.currentIndex = 0;
    this.state.completedFiles = 0;
    this.state.failedFiles = 0;
    this.state.results = [];
    
    console.log('队列已清空');
  }
  
  /**
   * 获取队列状态
   * @returns {Object} 队列状态信息
   */
  getQueueStatus() {
    return {
      totalFiles: this.queue.length,
      pendingFiles: this.queue.filter(item => item.status === 'pending').length,
      processingFiles: this.queue.filter(item => item.status === 'processing').length,
      completedFiles: this.queue.filter(item => item.status === 'completed').length,
      failedFiles: this.queue.filter(item => item.status === 'failed').length,
      isProcessing: this.state.isProcessing,
      currentIndex: this.state.currentIndex
    };
  }
  
  /**
   * 获取队列中的所有文件
   * @returns {Array} 队列项数组
   */
  getQueue() {
    return [...this.queue];
  }
  
  /**
   * 从队列中移除文件
   * @param {string} id - 队列项ID
   * @returns {boolean} 是否成功移除
   */
  removeFromQueue(id) {
    const index = this.queue.findIndex(item => item.id === id);
    
    if (index !== -1) {
      // 只能移除未处理的文件
      if (this.queue[index].status === 'pending') {
        this.queue.splice(index, 1);
        this.state.totalFiles = this.queue.length;
        console.log(`文件已从队列中移除: ID ${id}`);
        return true;
      } else {
        console.warn(`无法移除正在处理或已完成的文件: ID ${id}`);
        return false;
      }
    }
    
    return false;
  }
  
  /**
   * 批量下载所有完成的文件
   * @param {DownloadManager} downloadManager - 下载管理器实例
   */
  async downloadAll(downloadManager) {
    const completedItems = this.queue.filter(item => item.status === 'completed' && item.result);
    
    if (completedItems.length === 0) {
      console.warn('没有可下载的文件');
      return;
    }
    
    console.log(`开始批量下载 ${completedItems.length} 个文件...`);
    
    for (const item of completedItems) {
      try {
        await downloadManager.download(item.result.blob, item.result.filename);
        
        // 添加延迟，避免浏览器阻止多个下载
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`下载失败: ${item.result.filename}`, error);
      }
    }
    
    console.log('批量下载完成');
  }
  
  /**
   * 设置进度回调
   * @param {Function} callback - 回调函数 (current, total, item)
   */
  onProgress(callback) {
    this.callbacks.onProgress = callback;
  }
  
  /**
   * 设置单文件完成回调
   * @param {Function} callback - 回调函数 (item, result)
   */
  onFileComplete(callback) {
    this.callbacks.onFileComplete = callback;
  }
  
  /**
   * 设置批处理完成回调
   * @param {Function} callback - 回调函数 (batchResult)
   */
  onBatchComplete(callback) {
    this.callbacks.onBatchComplete = callback;
  }
  
  /**
   * 设置错误回调
   * @param {Function} callback - 回调函数 (item, error)
   */
  onError(callback) {
    this.callbacks.onError = callback;
  }
  
  /**
   * 触发进度回调
   * @private
   */
  _triggerProgress(current, total, item) {
    if (typeof this.callbacks.onProgress === 'function') {
      this.callbacks.onProgress(current, total, item);
    }
  }
  
  /**
   * 触发单文件完成回调
   * @private
   */
  _triggerFileComplete(item, result) {
    if (typeof this.callbacks.onFileComplete === 'function') {
      this.callbacks.onFileComplete(item, result);
    }
  }
  
  /**
   * 触发批处理完成回调
   * @private
   */
  _triggerBatchComplete(batchResult) {
    if (typeof this.callbacks.onBatchComplete === 'function') {
      this.callbacks.onBatchComplete(batchResult);
    }
  }
  
  /**
   * 触发错误回调
   * @private
   */
  _triggerError(item, error) {
    if (typeof this.callbacks.onError === 'function') {
      this.callbacks.onError(item, error);
    }
  }
  
  /**
   * 获取处理统计信息
   * @returns {Object} 统计信息
   */
  getStatistics() {
    const completedItems = this.queue.filter(item => item.status === 'completed');
    const failedItems = this.queue.filter(item => item.status === 'failed');
    
    let totalProcessingTime = 0;
    let totalOriginalSize = 0;
    let totalDisguisedSize = 0;
    
    for (const item of completedItems) {
      if (item.startTime && item.endTime) {
        totalProcessingTime += (item.endTime - item.startTime);
      }
      
      if (item.result) {
        totalOriginalSize += item.result.originalSize;
        totalDisguisedSize += item.result.disguisedSize;
      }
    }
    
    return {
      totalFiles: this.queue.length,
      completedFiles: completedItems.length,
      failedFiles: failedItems.length,
      successRate: this.queue.length > 0 ? (completedItems.length / this.queue.length * 100).toFixed(2) + '%' : '0%',
      totalProcessingTime: totalProcessingTime,
      averageProcessingTime: completedItems.length > 0 ? Math.round(totalProcessingTime / completedItems.length) : 0,
      totalOriginalSize: totalOriginalSize,
      totalDisguisedSize: totalDisguisedSize,
      sizeIncrease: totalDisguisedSize - totalOriginalSize
    };
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BatchProcessor;
}
