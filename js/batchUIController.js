/**
 * 批量处理UI控制器
 * 管理批量处理的用户界面
 */

class BatchUIController {
  constructor(batchProcessor) {
    this.batchProcessor = batchProcessor;
    
    // DOM元素引用
    this.elements = {
      section: null,
      queue: null,
      stats: null,
      statTotal: null,
      statCompleted: null,
      statFailed: null,
      statProgress: null,
      startBtn: null,
      downloadAllBtn: null,
      clearBtn: null
    };
    
    // 状态
    this.isVisible = false;
  }
  
  /**
   * 初始化批量UI控制器
   */
  init() {
    try {
      // 查找DOM元素
      this._findElements();
      
      // 注册事件监听器
      this._registerEventListeners();
      
      console.log('批量UI控制器初始化成功');
      return true;
    } catch (error) {
      console.error('批量UI控制器初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 查找DOM元素
   * @private
   */
  _findElements() {
    this.elements.section = document.getElementById('batchProcessingSection');
    this.elements.queue = document.getElementById('batchQueue');
    this.elements.stats = document.getElementById('batchStats');
    this.elements.statTotal = document.getElementById('statTotal');
    this.elements.statCompleted = document.getElementById('statCompleted');
    this.elements.statFailed = document.getElementById('statFailed');
    this.elements.statProgress = document.getElementById('statProgress');
    this.elements.startBtn = document.getElementById('startBatchBtn');
    this.elements.downloadAllBtn = document.getElementById('downloadAllBtn');
    this.elements.clearBtn = document.getElementById('clearBatchBtn');
  }
  
  /**
   * 注册事件监听器
   * @private
   */
  _registerEventListeners() {
    // 开始批量处理按钮
    if (this.elements.startBtn) {
      this.elements.startBtn.addEventListener('click', () => {
        this._handleStartBatch();
      });
    }
    
    // 下载全部按钮
    if (this.elements.downloadAllBtn) {
      this.elements.downloadAllBtn.addEventListener('click', () => {
        this._handleDownloadAll();
      });
    }
    
    // 清空队列按钮
    if (this.elements.clearBtn) {
      this.elements.clearBtn.addEventListener('click', () => {
        this._handleClearQueue();
      });
    }
  }
  
  /**
   * 处理开始批量处理
   * @private
   */
  _handleStartBatch() {
    const event = new CustomEvent('batch-start');
    document.dispatchEvent(event);
  }
  
  /**
   * 处理下载全部
   * @private
   */
  _handleDownloadAll() {
    const event = new CustomEvent('batch-download-all');
    document.dispatchEvent(event);
  }
  
  /**
   * 处理清空队列
   * @private
   */
  _handleClearQueue() {
    if (confirm('确定要清空队列吗？')) {
      this.batchProcessor.clearQueue();
      this.updateQueue();
      this.updateStats();
    }
  }
  
  /**
   * 显示批量处理面板
   */
  show() {
    if (this.elements.section) {
      this.elements.section.style.display = 'block';
      this.isVisible = true;
    }
  }
  
  /**
   * 隐藏批量处理面板
   */
  hide() {
    if (this.elements.section) {
      this.elements.section.style.display = 'none';
      this.isVisible = false;
    }
  }
  
  /**
   * 更新队列显示
   */
  updateQueue() {
    if (!this.elements.queue) {
      return;
    }
    
    const queue = this.batchProcessor.getQueue();
    
    if (queue.length === 0) {
      this.elements.queue.innerHTML = '<p class="batch-empty">队列为空，请选择多个文件</p>';
      this._disableButton(this.elements.startBtn);
      return;
    }
    
    // 生成队列项HTML
    const queueHTML = queue.map(item => this._generateQueueItemHTML(item)).join('');
    this.elements.queue.innerHTML = queueHTML;
    
    // 注册队列项按钮事件
    this._registerQueueItemEvents();
    
    // 更新开始按钮状态
    const hasPending = queue.some(item => item.status === 'pending');
    if (hasPending && !this.batchProcessor.state.isProcessing) {
      this._enableButton(this.elements.startBtn);
    } else {
      this._disableButton(this.elements.startBtn);
    }
  }
  
  /**
   * 生成队列项HTML
   * @private
   */
  _generateQueueItemHTML(item) {
    const statusClass = item.status;
    const statusText = this._getStatusText(item.status);
    const statusIcon = this._getStatusIcon(item.status);
    
    let actionsHTML = '';
    
    if (item.status === 'pending') {
      actionsHTML = `
        <button class="batch-item-btn remove" data-id="${item.id}">移除</button>
      `;
    } else if (item.status === 'completed' && item.result) {
      actionsHTML = `
        <button class="batch-item-btn download" data-id="${item.id}">下载</button>
      `;
    }
    
    const fileSize = formatFileSize ? formatFileSize(item.sourceFile.size) : `${item.sourceFile.size} bytes`;
    
    return `
      <div class="batch-item ${statusClass}" data-id="${item.id}">
        <div class="batch-item-info">
          <div class="batch-item-name">${this._escapeHtml(item.sourceFile.name)}</div>
          <div class="batch-item-size">${fileSize}</div>
        </div>
        <div class="batch-item-status">
          <div class="status-icon ${statusClass}">${statusIcon}</div>
          <span class="status-text ${statusClass}">${statusText}</span>
        </div>
        <div class="batch-item-actions">
          ${actionsHTML}
        </div>
      </div>
    `;
  }
  
  /**
   * 获取状态文本
   * @private
   */
  _getStatusText(status) {
    const statusMap = {
      pending: '等待中',
      processing: '处理中',
      completed: '已完成',
      failed: '失败'
    };
    
    return statusMap[status] || status;
  }
  
  /**
   * 获取状态图标
   * @private
   */
  _getStatusIcon(status) {
    const iconMap = {
      pending: '○',
      processing: '◐',
      completed: '✓',
      failed: '✗'
    };
    
    return iconMap[status] || '?';
  }
  
  /**
   * 注册队列项按钮事件
   * @private
   */
  _registerQueueItemEvents() {
    // 移除按钮
    const removeButtons = this.elements.queue.querySelectorAll('.batch-item-btn.remove');
    removeButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseFloat(btn.dataset.id);
        this.batchProcessor.removeFromQueue(id);
        this.updateQueue();
        this.updateStats();
      });
    });
    
    // 下载按钮
    const downloadButtons = this.elements.queue.querySelectorAll('.batch-item-btn.download');
    downloadButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseFloat(btn.dataset.id);
        const event = new CustomEvent('batch-download-single', {
          detail: { id: id }
        });
        document.dispatchEvent(event);
      });
    });
  }
  
  /**
   * 更新统计信息
   */
  updateStats() {
    const status = this.batchProcessor.getQueueStatus();
    
    if (status.totalFiles === 0) {
      if (this.elements.stats) {
        this.elements.stats.style.display = 'none';
      }
      return;
    }
    
    if (this.elements.stats) {
      this.elements.stats.style.display = 'grid';
    }
    
    if (this.elements.statTotal) {
      this.elements.statTotal.textContent = status.totalFiles;
    }
    
    if (this.elements.statCompleted) {
      this.elements.statCompleted.textContent = status.completedFiles;
    }
    
    if (this.elements.statFailed) {
      this.elements.statFailed.textContent = status.failedFiles;
    }
    
    if (this.elements.statProgress) {
      const progress = status.totalFiles > 0 
        ? Math.round((status.completedFiles + status.failedFiles) / status.totalFiles * 100)
        : 0;
      this.elements.statProgress.textContent = `${progress}%`;
    }
    
    // 更新下载全部按钮
    if (this.elements.downloadAllBtn) {
      if (status.completedFiles > 0) {
        this.elements.downloadAllBtn.style.display = 'inline-block';
        this._enableButton(this.elements.downloadAllBtn);
      } else {
        this.elements.downloadAllBtn.style.display = 'none';
      }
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
   * 转义HTML特殊字符
   * @private
   */
  _escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BatchUIController;
}
