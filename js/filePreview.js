/**
 * 文件预览模块
 * 提供文件预览和详细信息显示功能
 */

class FilePreview {
  constructor() {
    // DOM元素引用
    this.elements = {
      modal: null,
      overlay: null,
      closeBtn: null,
      previewImage: null,
      fileDetails: null
    };
    
    // 状态
    this.isVisible = false;
    this.currentFile = null;
  }
  
  /**
   * 初始化文件预览模块
   */
  init() {
    try {
      // 创建模态框DOM
      this._createModal();
      
      // 注册事件监听器
      this._registerEventListeners();
      
      console.log('文件预览模块初始化成功');
      return true;
    } catch (error) {
      console.error('文件预览模块初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 创建模态框DOM
   * @private
   */
  _createModal() {
    // 创建模态框HTML
    const modalHTML = `
      <div id="filePreviewModal" class="preview-modal" style="display: none;">
        <div class="preview-overlay"></div>
        <div class="preview-content">
          <button class="preview-close" aria-label="关闭">×</button>
          
          <div class="preview-header">
            <h3 class="preview-title">文件预览</h3>
          </div>
          
          <div class="preview-body">
            <div class="preview-image-container">
              <img id="previewImage" class="preview-image" alt="预览图像">
              <p class="preview-no-image" style="display: none;">无法预览此文件</p>
            </div>
            
            <div class="preview-details" id="previewDetails">
              <!-- 文件详细信息将在这里显示 -->
            </div>
          </div>
          
          <div class="preview-footer">
            <button class="btn btn-secondary preview-btn-close">关闭</button>
          </div>
        </div>
      </div>
    `;
    
    // 添加到body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // 查找元素
    this.elements.modal = document.getElementById('filePreviewModal');
    this.elements.overlay = this.elements.modal.querySelector('.preview-overlay');
    this.elements.closeBtn = this.elements.modal.querySelector('.preview-close');
    this.elements.closeBtnFooter = this.elements.modal.querySelector('.preview-btn-close');
    this.elements.previewImage = document.getElementById('previewImage');
    this.elements.noImage = this.elements.modal.querySelector('.preview-no-image');
    this.elements.fileDetails = document.getElementById('previewDetails');
  }
  
  /**
   * 注册事件监听器
   * @private
   */
  _registerEventListeners() {
    // 关闭按钮
    if (this.elements.closeBtn) {
      this.elements.closeBtn.addEventListener('click', () => this.hide());
    }
    
    if (this.elements.closeBtnFooter) {
      this.elements.closeBtnFooter.addEventListener('click', () => this.hide());
    }
    
    // 点击遮罩层关闭
    if (this.elements.overlay) {
      this.elements.overlay.addEventListener('click', () => this.hide());
    }
    
    // ESC键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isVisible) {
        this.hide();
      }
    });
  }
  
  /**
   * 显示文件预览
   * @param {File|Blob} file - 要预览的文件
   * @param {Object} options - 预览选项
   * @param {Object} options.details - 额外的文件详细信息
   * @param {string} options.title - 自定义标题
   */
  async show(file, options = {}) {
    if (!file) {
      console.warn('没有提供文件');
      return;
    }
    
    this.currentFile = file;
    
    // 更新标题
    if (options.title) {
      const titleElement = this.elements.modal.querySelector('.preview-title');
      if (titleElement) {
        titleElement.textContent = options.title;
      }
    }
    
    // 显示模态框
    if (this.elements.modal) {
      this.elements.modal.style.display = 'flex';
      this.isVisible = true;
      
      // 添加动画类
      setTimeout(() => {
        this.elements.modal.classList.add('visible');
      }, 10);
    }
    
    // 加载预览图像
    await this._loadPreview(file);
    
    // 显示文件详细信息
    this._showDetails(file, options.details);
  }
  
  /**
   * 加载预览图像
   * @private
   * @param {File|Blob} file - 文件对象
   */
  async _loadPreview(file) {
    // 检查是否为图像文件
    const isImage = file.type && file.type.startsWith('image/');
    
    if (isImage) {
      try {
        // 创建对象URL
        const url = URL.createObjectURL(file);
        
        // 加载图像
        this.elements.previewImage.src = url;
        this.elements.previewImage.style.display = 'block';
        this.elements.noImage.style.display = 'none';
        
        // 图像加载完成后释放URL
        this.elements.previewImage.onload = () => {
          URL.revokeObjectURL(url);
        };
        
        // 图像加载失败
        this.elements.previewImage.onerror = () => {
          URL.revokeObjectURL(url);
          this.elements.previewImage.style.display = 'none';
          this.elements.noImage.style.display = 'block';
        };
        
      } catch (error) {
        console.error('加载预览图像失败:', error);
        this.elements.previewImage.style.display = 'none';
        this.elements.noImage.style.display = 'block';
      }
    } else {
      // 非图像文件，显示提示
      this.elements.previewImage.style.display = 'none';
      this.elements.noImage.style.display = 'block';
      this.elements.noImage.textContent = '此文件类型不支持预览';
    }
  }
  
  /**
   * 显示文件详细信息
   * @private
   * @param {File|Blob} file - 文件对象
   * @param {Object} extraDetails - 额外的详细信息
   */
  _showDetails(file, extraDetails = {}) {
    if (!this.elements.fileDetails) {
      return;
    }
    
    // 基本文件信息
    const details = {
      '文件名': file.name || '未知',
      '文件大小': formatFileSize ? formatFileSize(file.size) : `${file.size} bytes`,
      '文件类型': file.type || '未知',
      '最后修改': file.lastModified ? new Date(file.lastModified).toLocaleString('zh-CN') : '未知'
    };
    
    // 合并额外信息
    Object.assign(details, extraDetails);
    
    // 生成HTML
    const detailsHTML = Object.entries(details)
      .map(([label, value]) => `
        <div class="detail-row">
          <span class="detail-label">${this._escapeHtml(label)}:</span>
          <span class="detail-value">${this._escapeHtml(String(value))}</span>
        </div>
      `)
      .join('');
    
    this.elements.fileDetails.innerHTML = detailsHTML;
  }
  
  /**
   * 隐藏文件预览
   */
  hide() {
    if (!this.isVisible) {
      return;
    }
    
    // 移除动画类
    if (this.elements.modal) {
      this.elements.modal.classList.remove('visible');
      
      // 等待动画完成后隐藏
      setTimeout(() => {
        this.elements.modal.style.display = 'none';
        this.isVisible = false;
        
        // 清理
        this._cleanup();
      }, 300);
    }
  }
  
  /**
   * 清理资源
   * @private
   */
  _cleanup() {
    // 清空图像
    if (this.elements.previewImage) {
      this.elements.previewImage.src = '';
    }
    
    // 清空详细信息
    if (this.elements.fileDetails) {
      this.elements.fileDetails.innerHTML = '';
    }
    
    this.currentFile = null;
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
   * 预览伪装结果
   * @param {Object} result - 伪装结果对象
   */
  async previewDisguisedFile(result) {
    if (!result || !result.blob) {
      console.warn('没有有效的伪装结果');
      return;
    }
    
    const extraDetails = {
      '伪装方法': result.methodDisplayName || result.method,
      '原始大小': formatFileSize ? formatFileSize(result.originalSize) : `${result.originalSize} bytes`,
      '伪装后大小': formatFileSize ? formatFileSize(result.disguisedSize) : `${result.disguisedSize} bytes`,
      '大小增加': formatFileSize ? formatFileSize(result.disguisedSize - result.originalSize) : `${result.disguisedSize - result.originalSize} bytes`,
      '处理时间': result.processingTime ? `${result.processingTime}ms` : '未知'
    };
    
    await this.show(result.blob, {
      title: '伪装文件预览',
      details: extraDetails
    });
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FilePreview;
}
