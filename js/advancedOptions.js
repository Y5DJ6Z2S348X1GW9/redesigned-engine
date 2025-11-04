/**
 * 高级选项管理模块
 * 管理用户的高级配置选项
 */

class AdvancedOptions {
  constructor() {
    // 默认选项
    this.options = {
      manualMethodSelect: false,
      selectedMethod: 'auto',
      customFilename: false,
      filenameValue: '',
      preserveMetadata: false
    };
    
    // DOM元素引用
    this.elements = {
      section: null,
      toggleBtn: null,
      manualMethodCheckbox: null,
      methodSelect: null,
      methodSelectDetails: null,
      methodHint: null,
      customFilenameCheckbox: null,
      filenameInput: null,
      filenameDetails: null,
      preserveMetadataCheckbox: null,
      applyBtn: null,
      resetBtn: null
    };
    
    // 方法描述信息
    this.methodDescriptions = {
      auto: '根据文件类型自动选择最佳方法',
      simpleConcat: '将文件数据直接拼接到图像末尾，速度最快',
      offsetInjection: '在图像元数据中注入偏移量信息，更隐蔽',
      multiSegmentInterleave: '将文件分段插入图像中，最大化图像完整性',
      zipCommentMethod: '利用ZIP格式特性，专门优化ZIP文件'
    };
    
    // 状态
    this.isVisible = false;
  }
  
  /**
   * 初始化高级选项模块
   */
  init() {
    try {
      // 查找DOM元素
      this._findElements();
      
      // 注册事件监听器
      this._registerEventListeners();
      
      // 加载保存的选项
      this._loadSavedOptions();
      
      console.log('高级选项模块初始化成功');
      return true;
    } catch (error) {
      console.error('高级选项模块初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 查找DOM元素
   * @private
   */
  _findElements() {
    this.elements.section = document.getElementById('advancedOptionsSection');
    this.elements.toggleBtn = document.getElementById('advancedOptionsBtn');
    this.elements.manualMethodCheckbox = document.getElementById('manualMethodSelect');
    this.elements.methodSelect = document.getElementById('methodSelect');
    this.elements.methodSelectDetails = document.getElementById('methodSelectDetails');
    this.elements.methodHint = document.getElementById('methodHint');
    this.elements.customFilenameCheckbox = document.getElementById('customFilename');
    this.elements.filenameInput = document.getElementById('filenameInput');
    this.elements.filenameDetails = document.getElementById('filenameDetails');
    this.elements.preserveMetadataCheckbox = document.getElementById('preserveMetadata');
    this.elements.applyBtn = document.getElementById('applyOptionsBtn');
    this.elements.resetBtn = document.getElementById('resetOptionsBtn');
  }
  
  /**
   * 注册事件监听器
   * @private
   */
  _registerEventListeners() {
    // 切换高级选项面板
    if (this.elements.toggleBtn) {
      this.elements.toggleBtn.addEventListener('click', () => this.toggle());
    }
    
    // 手动方法选择复选框
    if (this.elements.manualMethodCheckbox) {
      this.elements.manualMethodCheckbox.addEventListener('change', (e) => {
        this._toggleMethodSelect(e.target.checked);
      });
    }
    
    // 方法选择下拉框
    if (this.elements.methodSelect) {
      this.elements.methodSelect.addEventListener('change', (e) => {
        this._updateMethodHint(e.target.value);
      });
    }
    
    // 自定义文件名复选框
    if (this.elements.customFilenameCheckbox) {
      this.elements.customFilenameCheckbox.addEventListener('change', (e) => {
        this._toggleFilenameInput(e.target.checked);
      });
    }
    
    // 应用按钮
    if (this.elements.applyBtn) {
      this.elements.applyBtn.addEventListener('click', () => {
        this.apply();
      });
    }
    
    // 重置按钮
    if (this.elements.resetBtn) {
      this.elements.resetBtn.addEventListener('click', () => {
        this.reset();
      });
    }
  }
  
  /**
   * 切换方法选择区域显示
   * @private
   */
  _toggleMethodSelect(show) {
    if (this.elements.methodSelectDetails) {
      this.elements.methodSelectDetails.style.display = show ? 'block' : 'none';
    }
  }
  
  /**
   * 更新方法提示信息
   * @private
   */
  _updateMethodHint(method) {
    if (this.elements.methodHint) {
      const description = this.methodDescriptions[method] || '未知方法';
      this.elements.methodHint.textContent = description;
    }
  }
  
  /**
   * 切换文件名输入区域显示
   * @private
   */
  _toggleFilenameInput(show) {
    if (this.elements.filenameDetails) {
      this.elements.filenameDetails.style.display = show ? 'block' : 'none';
    }
    
    // 如果显示，聚焦到输入框
    if (show && this.elements.filenameInput) {
      setTimeout(() => {
        this.elements.filenameInput.focus();
      }, 100);
    }
  }
  
  /**
   * 切换高级选项面板显示/隐藏
   */
  toggle() {
    this.isVisible = !this.isVisible;
    
    if (this.elements.section) {
      this.elements.section.style.display = this.isVisible ? 'block' : 'none';
    }
    
    // 更新按钮文本
    if (this.elements.toggleBtn) {
      const btnText = this.elements.toggleBtn.querySelector('.btn-text');
      if (btnText) {
        btnText.textContent = this.isVisible ? '隐藏高级选项' : '高级选项';
      }
    }
  }
  
  /**
   * 显示高级选项面板
   */
  show() {
    if (!this.isVisible) {
      this.toggle();
    }
  }
  
  /**
   * 隐藏高级选项面板
   */
  hide() {
    if (this.isVisible) {
      this.toggle();
    }
  }
  
  /**
   * 应用选项
   */
  apply() {
    // 读取当前UI状态
    this.options.manualMethodSelect = this.elements.manualMethodCheckbox?.checked || false;
    this.options.selectedMethod = this.elements.methodSelect?.value || 'auto';
    this.options.customFilename = this.elements.customFilenameCheckbox?.checked || false;
    this.options.filenameValue = this.elements.filenameInput?.value.trim() || '';
    this.options.preserveMetadata = this.elements.preserveMetadataCheckbox?.checked || false;
    
    // 保存到localStorage
    this._saveOptions();
    
    // 触发选项应用事件
    const event = new CustomEvent('advanced-options-applied', {
      detail: { options: this.getOptions() }
    });
    document.dispatchEvent(event);
    
    console.log('高级选项已应用:', this.options);
    
    // 显示反馈
    this._showFeedback('选项已应用');
  }
  
  /**
   * 重置选项到默认值
   */
  reset() {
    // 重置选项值
    this.options = {
      manualMethodSelect: false,
      selectedMethod: 'auto',
      customFilename: false,
      filenameValue: '',
      preserveMetadata: false
    };
    
    // 更新UI
    this._updateUI();
    
    // 保存到localStorage
    this._saveOptions();
    
    console.log('高级选项已重置');
    
    // 显示反馈
    this._showFeedback('选项已重置');
  }
  
  /**
   * 更新UI以反映当前选项
   * @private
   */
  _updateUI() {
    if (this.elements.manualMethodCheckbox) {
      this.elements.manualMethodCheckbox.checked = this.options.manualMethodSelect;
      this._toggleMethodSelect(this.options.manualMethodSelect);
    }
    
    if (this.elements.methodSelect) {
      this.elements.methodSelect.value = this.options.selectedMethod;
      this._updateMethodHint(this.options.selectedMethod);
    }
    
    if (this.elements.customFilenameCheckbox) {
      this.elements.customFilenameCheckbox.checked = this.options.customFilename;
      this._toggleFilenameInput(this.options.customFilename);
    }
    
    if (this.elements.filenameInput) {
      this.elements.filenameInput.value = this.options.filenameValue;
    }
    
    if (this.elements.preserveMetadataCheckbox) {
      this.elements.preserveMetadataCheckbox.checked = this.options.preserveMetadata;
    }
  }
  
  /**
   * 显示反馈消息
   * @private
   */
  _showFeedback(message) {
    // 创建临时反馈元素
    const feedback = document.createElement('div');
    feedback.className = 'options-feedback';
    feedback.textContent = message;
    feedback.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: var(--success-color);
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      animation: slideInRight 0.3s ease-out;
    `;
    
    document.body.appendChild(feedback);
    
    // 3秒后移除
    setTimeout(() => {
      feedback.style.animation = 'slideOutRight 0.3s ease-out';
      setTimeout(() => {
        document.body.removeChild(feedback);
      }, 300);
    }, 3000);
  }
  
  /**
   * 保存选项到localStorage
   * @private
   */
  _saveOptions() {
    try {
      localStorage.setItem('advancedOptions', JSON.stringify(this.options));
    } catch (error) {
      console.warn('无法保存高级选项到localStorage:', error);
    }
  }
  
  /**
   * 从localStorage加载选项
   * @private
   */
  _loadSavedOptions() {
    try {
      const saved = localStorage.getItem('advancedOptions');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.options = { ...this.options, ...parsed };
        this._updateUI();
        console.log('已加载保存的高级选项');
      }
    } catch (error) {
      console.warn('无法从localStorage加载高级选项:', error);
    }
  }
  
  /**
   * 获取当前选项
   * @returns {Object} 选项对象
   */
  getOptions() {
    return { ...this.options };
  }
  
  /**
   * 设置选项
   * @param {Object} options - 选项对象
   */
  setOptions(options) {
    this.options = { ...this.options, ...options };
    this._updateUI();
    this._saveOptions();
  }
  
  /**
   * 获取伪装选项（用于传递给伪装引擎）
   * @returns {Object} 伪装选项对象
   */
  getDisguiseOptions() {
    const options = {};
    
    // 方法选择
    if (this.options.manualMethodSelect && this.options.selectedMethod !== 'auto') {
      options.method = this.options.selectedMethod;
      options.autoSelect = false;
    }
    
    // 自定义文件名
    if (this.options.customFilename && this.options.filenameValue) {
      options.customFilename = this.options.filenameValue;
    }
    
    // 元数据保留
    if (this.options.preserveMetadata) {
      options.preserveMetadata = true;
    }
    
    return options;
  }
  
  /**
   * 检查是否启用了手动方法选择
   * @returns {boolean}
   */
  isManualMethodEnabled() {
    return this.options.manualMethodSelect;
  }
  
  /**
   * 获取选中的方法
   * @returns {string}
   */
  getSelectedMethod() {
    return this.options.selectedMethod;
  }
  
  /**
   * 检查是否启用了自定义文件名
   * @returns {boolean}
   */
  isCustomFilenameEnabled() {
    return this.options.customFilename && this.options.filenameValue.length > 0;
  }
  
  /**
   * 获取自定义文件名
   * @returns {string}
   */
  getCustomFilename() {
    return this.options.filenameValue;
  }
  
  /**
   * 检查是否启用了元数据保留
   * @returns {boolean}
   */
  isPreserveMetadataEnabled() {
    return this.options.preserveMetadata;
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AdvancedOptions;
}
