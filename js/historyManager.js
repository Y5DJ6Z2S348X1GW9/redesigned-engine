/**
 * 历史记录管理模块
 * 使用localStorage记录处理历史
 */

class HistoryManager {
  constructor() {
    // 配置
    this.config = {
      storageKey: 'disguise-history',
      maxHistoryItems: 50, // 最多保存50条记录
      keepBlobInMemory: false // 不在localStorage中保存Blob数据
    };
    
    // 内存中的Blob缓存（用于重新下载）
    this.blobCache = new Map();
    
    // 历史记录
    this.history = [];
    
    // 加载历史记录
    this._loadHistory();
  }
  
  /**
   * 添加记录到历史
   * @param {Object} result - 伪装结果对象
   */
  addToHistory(result) {
    if (!result) {
      return;
    }
    
    // 创建历史记录项
    const historyItem = {
      id: Date.now() + Math.random(),
      timestamp: Date.now(),
      sourceFileName: result.sourceInfo?.name || '未知',
      sourceFileSize: result.originalSize,
      coverImageName: result.imageInfo?.name || '未知',
      disguisedFileName: result.filename,
      disguisedFileSize: result.disguisedSize,
      method: result.method,
      methodDisplayName: result.methodDisplayName,
      processingTime: result.processingTime,
      success: true
    };
    
    // 添加到历史记录数组开头
    this.history.unshift(historyItem);
    
    // 限制历史记录数量
    if (this.history.length > this.config.maxHistoryItems) {
      const removed = this.history.splice(this.config.maxHistoryItems);
      
      // 清理被移除项的Blob缓存
      removed.forEach(item => {
        this.blobCache.delete(item.id);
      });
    }
    
    // 如果配置允许，缓存Blob到内存
    if (this.config.keepBlobInMemory && result.blob) {
      this.blobCache.set(historyItem.id, {
        blob: result.blob,
        filename: result.filename
      });
    }
    
    // 保存到localStorage
    this._saveHistory();
    
    console.log('已添加到历史记录:', historyItem);
    
    return historyItem.id;
  }
  
  /**
   * 获取历史记录列表
   * @param {number} limit - 限制返回数量
   * @returns {Array} 历史记录数组
   */
  getHistory(limit = null) {
    if (limit && limit > 0) {
      return this.history.slice(0, limit);
    }
    
    return [...this.history];
  }
  
  /**
   * 根据ID获取历史记录项
   * @param {string} id - 记录ID
   * @returns {Object|null} 历史记录项
   */
  getHistoryItem(id) {
    return this.history.find(item => item.id === id) || null;
  }
  
  /**
   * 检查Blob是否在缓存中
   * @param {string} id - 记录ID
   * @returns {boolean}
   */
  hasBlobInCache(id) {
    return this.blobCache.has(id);
  }
  
  /**
   * 从缓存中获取Blob
   * @param {string} id - 记录ID
   * @returns {Object|null} {blob, filename}
   */
  getBlobFromCache(id) {
    return this.blobCache.get(id) || null;
  }
  
  /**
   * 清除指定记录
   * @param {string} id - 记录ID
   * @returns {boolean} 是否成功删除
   */
  removeHistoryItem(id) {
    const index = this.history.findIndex(item => item.id === id);
    
    if (index !== -1) {
      this.history.splice(index, 1);
      this.blobCache.delete(id);
      this._saveHistory();
      
      console.log('已删除历史记录:', id);
      return true;
    }
    
    return false;
  }
  
  /**
   * 清空所有历史记录
   */
  clearHistory() {
    this.history = [];
    this.blobCache.clear();
    this._saveHistory();
    
    console.log('已清空所有历史记录');
  }
  
  /**
   * 获取统计信息
   * @returns {Object} 统计信息
   */
  getStatistics() {
    if (this.history.length === 0) {
      return {
        totalRecords: 0,
        totalProcessingTime: 0,
        averageProcessingTime: 0,
        totalOriginalSize: 0,
        totalDisguisedSize: 0,
        mostUsedMethod: null,
        oldestRecord: null,
        newestRecord: null
      };
    }
    
    let totalProcessingTime = 0;
    let totalOriginalSize = 0;
    let totalDisguisedSize = 0;
    const methodCounts = {};
    
    for (const item of this.history) {
      totalProcessingTime += item.processingTime || 0;
      totalOriginalSize += item.sourceFileSize || 0;
      totalDisguisedSize += item.disguisedFileSize || 0;
      
      const method = item.method || 'unknown';
      methodCounts[method] = (methodCounts[method] || 0) + 1;
    }
    
    // 找出最常用的方法
    let mostUsedMethod = null;
    let maxCount = 0;
    
    for (const [method, count] of Object.entries(methodCounts)) {
      if (count > maxCount) {
        maxCount = count;
        mostUsedMethod = method;
      }
    }
    
    return {
      totalRecords: this.history.length,
      totalProcessingTime: totalProcessingTime,
      averageProcessingTime: this.history.length > 0 ? Math.round(totalProcessingTime / this.history.length) : 0,
      totalOriginalSize: totalOriginalSize,
      totalDisguisedSize: totalDisguisedSize,
      mostUsedMethod: mostUsedMethod,
      oldestRecord: this.history[this.history.length - 1],
      newestRecord: this.history[0]
    };
  }
  
  /**
   * 搜索历史记录
   * @param {string} query - 搜索关键词
   * @returns {Array} 匹配的历史记录
   */
  searchHistory(query) {
    if (!query || query.trim() === '') {
      return this.getHistory();
    }
    
    const lowerQuery = query.toLowerCase();
    
    return this.history.filter(item => {
      return (
        item.sourceFileName.toLowerCase().includes(lowerQuery) ||
        item.coverImageName.toLowerCase().includes(lowerQuery) ||
        item.disguisedFileName.toLowerCase().includes(lowerQuery) ||
        item.methodDisplayName?.toLowerCase().includes(lowerQuery)
      );
    });
  }
  
  /**
   * 导出历史记录为JSON
   * @returns {string} JSON字符串
   */
  exportHistory() {
    return JSON.stringify(this.history, null, 2);
  }
  
  /**
   * 从JSON导入历史记录
   * @param {string} jsonString - JSON字符串
   * @returns {boolean} 是否成功导入
   */
  importHistory(jsonString) {
    try {
      const imported = JSON.parse(jsonString);
      
      if (!Array.isArray(imported)) {
        throw new Error('导入的数据不是数组格式');
      }
      
      // 合并导入的记录
      this.history = [...imported, ...this.history];
      
      // 限制数量
      if (this.history.length > this.config.maxHistoryItems) {
        this.history = this.history.slice(0, this.config.maxHistoryItems);
      }
      
      this._saveHistory();
      
      console.log(`成功导入 ${imported.length} 条历史记录`);
      return true;
      
    } catch (error) {
      console.error('导入历史记录失败:', error);
      return false;
    }
  }
  
  /**
   * 从localStorage加载历史记录
   * @private
   */
  _loadHistory() {
    try {
      const stored = localStorage.getItem(this.config.storageKey);
      
      if (stored) {
        this.history = JSON.parse(stored);
        console.log(`已加载 ${this.history.length} 条历史记录`);
      }
    } catch (error) {
      console.error('加载历史记录失败:', error);
      this.history = [];
    }
  }
  
  /**
   * 保存历史记录到localStorage
   * @private
   */
  _saveHistory() {
    try {
      const jsonString = JSON.stringify(this.history);
      localStorage.setItem(this.config.storageKey, jsonString);
    } catch (error) {
      console.error('保存历史记录失败:', error);
      
      // 如果是配额超出错误，尝试清理旧记录
      if (error.name === 'QuotaExceededError') {
        console.warn('localStorage配额已满，清理旧记录...');
        
        // 只保留最近的一半记录
        this.history = this.history.slice(0, Math.floor(this.config.maxHistoryItems / 2));
        
        try {
          const jsonString = JSON.stringify(this.history);
          localStorage.setItem(this.config.storageKey, jsonString);
          console.log('已清理旧记录并重新保存');
        } catch (retryError) {
          console.error('重试保存失败:', retryError);
        }
      }
    }
  }
  
  /**
   * 启用Blob内存缓存
   */
  enableBlobCache() {
    this.config.keepBlobInMemory = true;
    console.log('已启用Blob内存缓存');
  }
  
  /**
   * 禁用Blob内存缓存
   */
  disableBlobCache() {
    this.config.keepBlobInMemory = false;
    this.blobCache.clear();
    console.log('已禁用Blob内存缓存');
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = HistoryManager;
}
