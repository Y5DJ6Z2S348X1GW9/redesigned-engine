/**
 * 性能监控模块
 * 监控内存使用、处理性能和优化进度更新
 */

class PerformanceMonitor {
  constructor() {
    // 配置
    this.config = {
      memoryCheckInterval: 5000, // 每5秒检查一次内存
      progressUpdateThrottle: 100, // 进度更新节流（毫秒）
      memoryWarningThreshold: 0.8, // 内存警告阈值（80%）
      enableChunkedProcessing: true, // 启用分块处理
      chunkSize: 10 * 1024 * 1024 // 10MB块大小
    };
    
    // 性能指标
    this.metrics = {
      memoryUsage: 0,
      memoryLimit: 0,
      memoryPercentage: 0,
      processingTimes: [],
      averageProcessingTime: 0,
      totalFilesProcessed: 0
    };
    
    // 内存检查定时器
    this.memoryCheckTimer = null;
    
    // 进度更新节流
    this.lastProgressUpdate = 0;
    
    // 回调函数
    this.callbacks = {
      onMemoryWarning: null,
      onMemoryCritical: null,
      onPerformanceIssue: null
    };
  }
  
  /**
   * 启动性能监控
   */
  start() {
    // 开始内存监控
    this._startMemoryMonitoring();
    
    console.log('性能监控已启动');
  }
  
  /**
   * 停止性能监控
   */
  stop() {
    // 停止内存监控
    if (this.memoryCheckTimer) {
      clearInterval(this.memoryCheckTimer);
      this.memoryCheckTimer = null;
    }
    
    console.log('性能监控已停止');
  }
  
  /**
   * 开始内存监控
   * @private
   */
  _startMemoryMonitoring() {
    // 检查浏览器是否支持内存API
    if (!performance.memory) {
      console.warn('浏览器不支持内存监控API');
      return;
    }
    
    // 立即检查一次
    this._checkMemory();
    
    // 定期检查
    this.memoryCheckTimer = setInterval(() => {
      this._checkMemory();
    }, this.config.memoryCheckInterval);
  }
  
  /**
   * 检查内存使用情况
   * @private
   */
  _checkMemory() {
    if (!performance.memory) {
      return;
    }
    
    const memory = performance.memory;
    
    this.metrics.memoryUsage = memory.usedJSHeapSize;
    this.metrics.memoryLimit = memory.jsHeapSizeLimit;
    this.metrics.memoryPercentage = memory.usedJSHeapSize / memory.jsHeapSizeLimit;
    
    // 检查是否超过警告阈值
    if (this.metrics.memoryPercentage >= this.config.memoryWarningThreshold) {
      this._triggerMemoryWarning();
    }
    
    // 检查是否接近临界值（95%）
    if (this.metrics.memoryPercentage >= 0.95) {
      this._triggerMemoryCritical();
    }
  }
  
  /**
   * 触发内存警告回调
   * @private
   */
  _triggerMemoryWarning() {
    if (typeof this.callbacks.onMemoryWarning === 'function') {
      this.callbacks.onMemoryWarning(this.metrics);
    }
    
    console.warn('内存使用警告:', {
      used: formatFileSize(this.metrics.memoryUsage),
      limit: formatFileSize(this.metrics.memoryLimit),
      percentage: (this.metrics.memoryPercentage * 100).toFixed(2) + '%'
    });
  }
  
  /**
   * 触发内存临界回调
   * @private
   */
  _triggerMemoryCritical() {
    if (typeof this.callbacks.onMemoryCritical === 'function') {
      this.callbacks.onMemoryCritical(this.metrics);
    }
    
    console.error('内存使用临界:', {
      used: formatFileSize(this.metrics.memoryUsage),
      limit: formatFileSize(this.metrics.memoryLimit),
      percentage: (this.metrics.memoryPercentage * 100).toFixed(2) + '%'
    });
  }
  
  /**
   * 记录处理时间
   * @param {number} time - 处理时间（毫秒）
   */
  recordProcessingTime(time) {
    this.metrics.processingTimes.push(time);
    this.metrics.totalFilesProcessed++;
    
    // 只保留最近100次的记录
    if (this.metrics.processingTimes.length > 100) {
      this.metrics.processingTimes.shift();
    }
    
    // 计算平均处理时间
    const sum = this.metrics.processingTimes.reduce((a, b) => a + b, 0);
    this.metrics.averageProcessingTime = Math.round(sum / this.metrics.processingTimes.length);
  }
  
  /**
   * 节流进度更新
   * @param {Function} updateFn - 更新函数
   * @returns {boolean} 是否应该更新
   */
  shouldUpdateProgress(updateFn) {
    const now = Date.now();
    
    if (now - this.lastProgressUpdate >= this.config.progressUpdateThrottle) {
      this.lastProgressUpdate = now;
      
      if (typeof updateFn === 'function') {
        updateFn();
      }
      
      return true;
    }
    
    return false;
  }
  
  /**
   * 检查文件是否需要分块处理
   * @param {number} fileSize - 文件大小（字节）
   * @returns {boolean}
   */
  shouldUseChunkedProcessing(fileSize) {
    if (!this.config.enableChunkedProcessing) {
      return false;
    }
    
    // 如果文件大于块大小的2倍，使用分块处理
    return fileSize > this.config.chunkSize * 2;
  }
  
  /**
   * 计算最优块大小
   * @param {number} fileSize - 文件大小（字节）
   * @returns {number} 块大小（字节）
   */
  calculateOptimalChunkSize(fileSize) {
    // 根据可用内存动态调整块大小
    const availableMemory = this.metrics.memoryLimit - this.metrics.memoryUsage;
    const safeMemory = availableMemory * 0.5; // 使用50%的可用内存
    
    // 使用配置的块大小和安全内存中较小的值
    let chunkSize = Math.min(this.config.chunkSize, safeMemory);
    
    // 确保至少有1MB
    chunkSize = Math.max(chunkSize, 1024 * 1024);
    
    // 确保不超过文件大小
    chunkSize = Math.min(chunkSize, fileSize);
    
    return chunkSize;
  }
  
  /**
   * 获取性能指标
   * @returns {Object} 性能指标对象
   */
  getMetrics() {
    return {
      ...this.metrics,
      memoryUsageFormatted: formatFileSize ? formatFileSize(this.metrics.memoryUsage) : `${this.metrics.memoryUsage} bytes`,
      memoryLimitFormatted: formatFileSize ? formatFileSize(this.metrics.memoryLimit) : `${this.metrics.memoryLimit} bytes`,
      memoryPercentageFormatted: (this.metrics.memoryPercentage * 100).toFixed(2) + '%',
      averageProcessingTimeFormatted: `${this.metrics.averageProcessingTime}ms`
    };
  }
  
  /**
   * 建议垃圾回收（如果可能）
   */
  suggestGarbageCollection() {
    // 浏览器会自动进行垃圾回收，但我们可以尝试释放一些引用
    // 这主要是一个提示，实际的GC由浏览器控制
    
    if (this.metrics.memoryPercentage > 0.7) {
      console.log('建议进行垃圾回收，当前内存使用:', (this.metrics.memoryPercentage * 100).toFixed(2) + '%');
      
      // 触发性能问题回调
      if (typeof this.callbacks.onPerformanceIssue === 'function') {
        this.callbacks.onPerformanceIssue({
          type: 'high_memory',
          metrics: this.metrics
        });
      }
    }
  }
  
  /**
   * 设置内存警告回调
   * @param {Function} callback
   */
  onMemoryWarning(callback) {
    this.callbacks.onMemoryWarning = callback;
  }
  
  /**
   * 设置内存临界回调
   * @param {Function} callback
   */
  onMemoryCritical(callback) {
    this.callbacks.onMemoryCritical = callback;
  }
  
  /**
   * 设置性能问题回调
   * @param {Function} callback
   */
  onPerformanceIssue(callback) {
    this.callbacks.onPerformanceIssue = callback;
  }
  
  /**
   * 重置统计信息
   */
  resetStatistics() {
    this.metrics.processingTimes = [];
    this.metrics.averageProcessingTime = 0;
    this.metrics.totalFilesProcessed = 0;
    
    console.log('性能统计已重置');
  }
  
  /**
   * 获取性能建议
   * @returns {Array<string>} 建议列表
   */
  getPerformanceRecommendations() {
    const recommendations = [];
    
    // 内存相关建议
    if (this.metrics.memoryPercentage > 0.8) {
      recommendations.push('内存使用率较高，建议处理较小的文件或关闭其他标签页');
    }
    
    if (this.metrics.memoryPercentage > 0.9) {
      recommendations.push('内存使用率临界，强烈建议刷新页面或重启浏览器');
    }
    
    // 处理时间相关建议
    if (this.metrics.averageProcessingTime > 10000) {
      recommendations.push('平均处理时间较长，建议使用较小的文件或更快的设备');
    }
    
    // 浏览器相关建议
    if (!performance.memory) {
      recommendations.push('当前浏览器不支持内存监控，建议使用Chrome或Edge浏览器');
    }
    
    return recommendations;
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PerformanceMonitor;
}
