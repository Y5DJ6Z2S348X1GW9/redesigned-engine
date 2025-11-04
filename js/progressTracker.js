/**
 * 进度跟踪器模块
 * 负责跟踪和报告操作进度
 */

class ProgressTracker {
    constructor() {
        this.totalSteps = 0;
        this.currentStep = 0;
        this.percentage = 0;
        this.message = '';
        this.status = 'idle'; // 'idle' | 'processing' | 'complete' | 'error'
        this.startTime = null;
        this.callbacks = {
            onUpdate: null,
            onComplete: null,
            onError: null
        };
    }

    /**
     * 开始跟踪进度
     * @param {number} totalSteps - 总步骤数
     * @param {string} initialMessage - 初始消息
     */
    start(totalSteps, initialMessage = '开始处理...') {
        this.totalSteps = totalSteps;
        this.currentStep = 0;
        this.percentage = 0;
        this.message = initialMessage;
        this.status = 'processing';
        this.startTime = Date.now();
        
        this._notifyUpdate();
    }

    /**
     * 更新进度
     * @param {number} currentStep - 当前步骤
     * @param {string} message - 进度消息
     */
    update(currentStep, message = '') {
        if (this.status !== 'processing') {
            console.warn('ProgressTracker: 尝试更新非处理状态的进度');
            return;
        }

        this.currentStep = Math.min(currentStep, this.totalSteps);
        this.message = message;
        this.percentage = this.getPercentage();
        
        this._notifyUpdate();
    }

    /**
     * 增量更新进度（前进一步）
     * @param {string} message - 进度消息
     */
    increment(message = '') {
        this.update(this.currentStep + 1, message);
    }

    /**
     * 完成进度跟踪
     * @param {string} message - 完成消息
     */
    complete(message = '处理完成！') {
        this.currentStep = this.totalSteps;
        this.percentage = 100;
        this.message = message;
        this.status = 'complete';
        
        this._notifyComplete();
    }

    /**
     * 标记为错误状态
     * @param {string} message - 错误消息
     */
    error(message = '处理失败') {
        this.status = 'error';
        this.message = message;
        
        this._notifyError();
    }

    /**
     * 获取当前进度百分比
     * @returns {number} 进度百分比 (0-100)
     */
    getPercentage() {
        if (this.totalSteps === 0) {
            return 0;
        }
        return Math.round((this.currentStep / this.totalSteps) * 100);
    }

    /**
     * 获取已用时间（毫秒）
     * @returns {number} 已用时间
     */
    getElapsedTime() {
        if (!this.startTime) {
            return 0;
        }
        return Date.now() - this.startTime;
    }

    /**
     * 获取预计剩余时间（毫秒）
     * @returns {number} 预计剩余时间
     */
    getEstimatedTimeRemaining() {
        if (this.currentStep === 0 || !this.startTime) {
            return 0;
        }
        
        const elapsed = this.getElapsedTime();
        const avgTimePerStep = elapsed / this.currentStep;
        const remainingSteps = this.totalSteps - this.currentStep;
        
        return Math.round(avgTimePerStep * remainingSteps);
    }

    /**
     * 获取当前进度状态
     * @returns {object} 进度状态对象
     */
    getState() {
        return {
            current: this.currentStep,
            total: this.totalSteps,
            percentage: this.percentage,
            message: this.message,
            status: this.status,
            elapsedTime: this.getElapsedTime(),
            estimatedTimeRemaining: this.getEstimatedTimeRemaining()
        };
    }

    /**
     * 重置进度跟踪器
     */
    reset() {
        this.totalSteps = 0;
        this.currentStep = 0;
        this.percentage = 0;
        this.message = '';
        this.status = 'idle';
        this.startTime = null;
    }

    /**
     * 设置更新回调
     * @param {Function} callback - 更新时调用的回调函数
     */
    onUpdate(callback) {
        this.callbacks.onUpdate = callback;
    }

    /**
     * 设置完成回调
     * @param {Function} callback - 完成时调用的回调函数
     */
    onComplete(callback) {
        this.callbacks.onComplete = callback;
    }

    /**
     * 设置错误回调
     * @param {Function} callback - 错误时调用的回调函数
     */
    onError(callback) {
        this.callbacks.onError = callback;
    }

    /**
     * 通知更新
     * @private
     */
    _notifyUpdate() {
        if (this.callbacks.onUpdate) {
            this.callbacks.onUpdate(this.getState());
        }
    }

    /**
     * 通知完成
     * @private
     */
    _notifyComplete() {
        if (this.callbacks.onComplete) {
            this.callbacks.onComplete(this.getState());
        }
    }

    /**
     * 通知错误
     * @private
     */
    _notifyError() {
        if (this.callbacks.onError) {
            this.callbacks.onError(this.getState());
        }
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProgressTracker;
}
