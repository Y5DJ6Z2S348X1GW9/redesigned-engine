/**
 * 键盘导航模块
 * 提供完整的键盘导航支持和辅助功能
 */

class KeyboardNavigation {
  constructor() {
    this.isKeyboardMode = false;
    this.focusableElements = [];
    this.currentFocusIndex = -1;
    this.trapFocusElement = null;
    
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleFocusIn = this.handleFocusIn.bind(this);
  }
  
  /**
   * 初始化键盘导航
   */
  init() {
    try {
      // 监听键盘事件
      document.addEventListener('keydown', this.handleKeyDown);
      
      // 监听鼠标事件（用于切换模式）
      document.addEventListener('mousedown', this.handleMouseDown);
      
      // 监听焦点事件
      document.addEventListener('focusin', this.handleFocusIn);
      
      // 为上传区域添加键盘支持
      this._setupUploadAreaKeyboard();
      
      // 为自定义元素添加键盘支持
      this._setupCustomElementsKeyboard();
      
      console.log('✓ 键盘导航初始化成功');
      return true;
      
    } catch (error) {
      console.error('键盘导航初始化失败:', error);
      return false;
    }
  }
  
  /**
   * 处理键盘按下事件
   * @param {KeyboardEvent} event - 键盘事件
   */
  handleKeyDown(event) {
    // 检测Tab键，启用键盘模式
    if (event.key === 'Tab') {
      this.enableKeyboardMode();
    }
    
    // Escape键处理
    if (event.key === 'Escape') {
      this._handleEscape(event);
    }
    
    // Enter/Space键处理
    if (event.key === 'Enter' || event.key === ' ') {
      this._handleActivation(event);
    }
    
    // 箭头键处理
    if (event.key.startsWith('Arrow')) {
      this._handleArrowKeys(event);
    }
    
    // 快捷键处理
    this._handleShortcuts(event);
  }
  
  /**
   * 处理鼠标按下事件
   */
  handleMouseDown() {
    this.disableKeyboardMode();
  }
  
  /**
   * 处理焦点进入事件
   * @param {FocusEvent} event - 焦点事件
   */
  handleFocusIn(event) {
    // 更新当前焦点索引
    this._updateFocusIndex(event.target);
    
    // 确保焦点元素可见
    this._ensureVisible(event.target);
    
    // 更新实时区域
    this._announceElement(event.target);
  }
  
  /**
   * 启用键盘模式
   */
  enableKeyboardMode() {
    if (!this.isKeyboardMode) {
      this.isKeyboardMode = true;
      document.body.classList.add('keyboard-nav-active');
      console.log('键盘导航模式已启用');
    }
  }
  
  /**
   * 禁用键盘模式
   */
  disableKeyboardMode() {
    if (this.isKeyboardMode) {
      this.isKeyboardMode = false;
      document.body.classList.remove('keyboard-nav-active');
    }
  }
  
  /**
   * 设置上传区域的键盘支持
   * @private
   */
  _setupUploadAreaKeyboard() {
    const uploadAreas = document.querySelectorAll('.upload-area');
    
    uploadAreas.forEach(area => {
      // 添加键盘事件监听
      area.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const fileInput = area.querySelector('.file-input');
          if (fileInput) {
            fileInput.click();
          }
        }
      });
      
      // 添加拖放键盘提示
      area.addEventListener('focus', () => {
        area.setAttribute('aria-label', area.getAttribute('aria-label') + '，按Enter或空格键选择文件');
      });
    });
  }
  
  /**
   * 设置自定义元素的键盘支持
   * @private
   */
  _setupCustomElementsKeyboard() {
    // 为复选框标签添加键盘支持
    const checkboxLabels = document.querySelectorAll('.option-label');
    checkboxLabels.forEach(label => {
      label.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const checkbox = label.querySelector('.option-checkbox');
          if (checkbox) {
            checkbox.click();
          }
        }
      });
    });
    
    // 为卡片添加键盘支持
    const cards = document.querySelectorAll('.card[tabindex]');
    cards.forEach(card => {
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const button = card.querySelector('button, a');
          if (button) {
            button.click();
          }
        }
      });
    });
  }
  
  /**
   * 处理Escape键
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleEscape(event) {
    // 关闭模态框或面板
    const modal = document.querySelector('.modal[style*="display: block"]');
    if (modal) {
      event.preventDefault();
      modal.style.display = 'none';
      return;
    }
    
    // 关闭高级选项
    const advancedOptions = document.getElementById('advancedOptionsSection');
    if (advancedOptions && advancedOptions.style.display !== 'none') {
      event.preventDefault();
      advancedOptions.style.display = 'none';
      const btn = document.getElementById('advancedOptionsBtn');
      if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
      return;
    }
    
    // 关闭批量处理面板
    const batchSection = document.getElementById('batchProcessingSection');
    if (batchSection && batchSection.style.display !== 'none') {
      event.preventDefault();
      batchSection.style.display = 'none';
      return;
    }
  }
  
  /**
   * 处理激活键（Enter/Space）
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleActivation(event) {
    const target = event.target;
    
    // 如果是按钮或链接，让浏览器处理
    if (target.tagName === 'BUTTON' || target.tagName === 'A') {
      return;
    }
    
    // 如果元素有role="button"
    if (target.getAttribute('role') === 'button') {
      event.preventDefault();
      target.click();
    }
  }
  
  /**
   * 处理箭头键
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleArrowKeys(event) {
    const target = event.target;
    
    // 如果在列表中，处理上下箭头
    if (target.closest('[role="list"]')) {
      this._handleListNavigation(event);
    }
    
    // 如果在选项卡中，处理左右箭头
    if (target.closest('[role="tablist"]')) {
      this._handleTabNavigation(event);
    }
  }
  
  /**
   * 处理列表导航
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleListNavigation(event) {
    const list = event.target.closest('[role="list"]');
    const items = Array.from(list.querySelectorAll('[role="listitem"]'));
    const currentIndex = items.indexOf(event.target.closest('[role="listitem"]'));
    
    let nextIndex = currentIndex;
    
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      nextIndex = Math.min(currentIndex + 1, items.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      nextIndex = Math.max(currentIndex - 1, 0);
    }
    
    if (nextIndex !== currentIndex && items[nextIndex]) {
      const focusable = items[nextIndex].querySelector('button, a, [tabindex="0"]');
      if (focusable) {
        focusable.focus();
      } else {
        items[nextIndex].focus();
      }
    }
  }
  
  /**
   * 处理选项卡导航
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleTabNavigation(event) {
    const tablist = event.target.closest('[role="tablist"]');
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const currentIndex = tabs.indexOf(event.target);
    
    let nextIndex = currentIndex;
    
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    }
    
    if (nextIndex !== currentIndex && tabs[nextIndex]) {
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    }
  }
  
  /**
   * 处理快捷键
   * @private
   * @param {KeyboardEvent} event - 键盘事件
   */
  _handleShortcuts(event) {
    // Ctrl/Cmd + Enter: 开始伪装
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      const disguiseBtn = document.getElementById('disguiseBtn');
      if (disguiseBtn && !disguiseBtn.disabled) {
        disguiseBtn.click();
      }
    }
    
    // Ctrl/Cmd + R: 重置
    if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
      event.preventDefault();
      const resetBtn = document.getElementById('resetBtn');
      if (resetBtn) {
        resetBtn.click();
      }
    }
    
    // Ctrl/Cmd + O: 打开高级选项
    if ((event.ctrlKey || event.metaKey) && event.key === 'o') {
      event.preventDefault();
      const optionsBtn = document.getElementById('advancedOptionsBtn');
      if (optionsBtn) {
        optionsBtn.click();
      }
    }
  }
  
  /**
   * 更新焦点索引
   * @private
   * @param {Element} element - 当前焦点元素
   */
  _updateFocusIndex(element) {
    this.focusableElements = this._getFocusableElements();
    this.currentFocusIndex = this.focusableElements.indexOf(element);
  }
  
  /**
   * 获取所有可聚焦元素
   * @private
   * @returns {Array<Element>} 可聚焦元素数组
   */
  _getFocusableElements() {
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(', ');
    
    return Array.from(document.querySelectorAll(selector))
      .filter(el => {
        // 过滤不可见元素
        return el.offsetParent !== null;
      });
  }
  
  /**
   * 确保元素可见
   * @private
   * @param {Element} element - 目标元素
   */
  _ensureVisible(element) {
    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }
  
  /**
   * 通过实时区域宣布元素
   * @private
   * @param {Element} element - 目标元素
   */
  _announceElement(element) {
    const liveRegion = document.getElementById('liveRegion');
    if (!liveRegion) return;
    
    // 获取元素的可访问名称
    const label = element.getAttribute('aria-label') ||
                  element.getAttribute('title') ||
                  element.textContent?.trim() ||
                  '';
    
    if (label) {
      liveRegion.textContent = `当前焦点: ${label}`;
      
      // 清除消息
      setTimeout(() => {
        liveRegion.textContent = '';
      }, 1000);
    }
  }
  
  /**
   * 设置焦点陷阱
   * @param {Element} element - 要陷阱焦点的元素
   */
  trapFocus(element) {
    this.trapFocusElement = element;
    
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];
    
    const handleTrapKeyDown = (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstFocusable) {
            e.preventDefault();
            lastFocusable.focus();
          }
        } else {
          if (document.activeElement === lastFocusable) {
            e.preventDefault();
            firstFocusable.focus();
          }
        }
      }
    };
    
    element.addEventListener('keydown', handleTrapKeyDown);
    element._trapKeyDownHandler = handleTrapKeyDown;
    
    // 聚焦第一个元素
    if (firstFocusable) {
      firstFocusable.focus();
    }
  }
  
  /**
   * 释放焦点陷阱
   */
  releaseFocusTrap() {
    if (this.trapFocusElement && this.trapFocusElement._trapKeyDownHandler) {
      this.trapFocusElement.removeEventListener('keydown', this.trapFocusElement._trapKeyDownHandler);
      delete this.trapFocusElement._trapKeyDownHandler;
      this.trapFocusElement = null;
    }
  }
  
  /**
   * 销毁键盘导航
   */
  destroy() {
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('mousedown', this.handleMouseDown);
    document.removeEventListener('focusin', this.handleFocusIn);
    
    this.releaseFocusTrap();
    
    document.body.classList.remove('keyboard-nav-active');
    
    console.log('✓ 键盘导航已销毁');
  }
}

// 导出模块
if (typeof window !== 'undefined') {
  window.KeyboardNavigation = KeyboardNavigation;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = KeyboardNavigation;
}
