/**
 * 下载管理器模块
 * 负责处理文件下载操作
 */

class DownloadManager {
    constructor() {
        this.downloadHistory = [];
        this.maxHistorySize = 10;
    }

    /**
     * 触发文件下载
     * @param {Blob} blob - 要下载的文件Blob
     * @param {string} filename - 文件名
     * @returns {boolean} 是否成功触发下载
     */
    download(blob, filename) {
        try {
            // 验证输入
            if (!(blob instanceof Blob)) {
                throw new Error('无效的Blob对象');
            }
            
            if (!filename || typeof filename !== 'string') {
                throw new Error('无效的文件名');
            }

            // 创建下载链接
            const url = this.createDownloadLink(blob);
            
            // 创建临时a标签并触发下载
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

            // 记录下载历史
            this._addToHistory({
                filename: filename,
                size: blob.size,
                timestamp: Date.now(),
                type: blob.type
            });

            return true;
        } catch (error) {
            console.error('下载失败:', error);
            return false;
        }
    }

    /**
     * 创建下载链接
     * @param {Blob} blob - Blob对象
     * @returns {string} 对象URL
     */
    createDownloadLink(blob) {
        return URL.createObjectURL(blob);
    }

    /**
     * 生成伪装文件名
     * @param {string} originalFilename - 原始文件名
     * @param {string} coverImageFilename - 伪装图像文件名
     * @param {string} method - 使用的伪装方法
     * @returns {string} 生成的文件名
     */
    generateDisguisedFilename(originalFilename, coverImageFilename, method = '') {
        // 获取伪装图像的扩展名
        const imageExt = this._getFileExtension(coverImageFilename);
        
        // 获取原始文件名（不含扩展名）
        const originalName = this._getFilenameWithoutExtension(originalFilename);
        const coverName = this._getFilenameWithoutExtension(coverImageFilename);
        
        // 生成新文件名
        // 格式: 原始文件名_disguised.图像扩展名
        let newFilename = `${originalName}_disguised`;
        
        // 如果有方法信息，添加到文件名中
        if (method) {
            const methodShort = this._getMethodShortName(method);
            newFilename += `_${methodShort}`;
        }
        
        // 添加图像扩展名
        newFilename += `.${imageExt}`;
        
        return newFilename;
    }

    /**
     * 批量下载文件
     * @param {Array} files - 文件数组，每个元素包含 {blob, filename}
     * @param {number} delay - 下载间隔（毫秒）
     * @returns {Promise<Array>} 下载结果数组
     */
    async downloadMultiple(files, delay = 500) {
        const results = [];
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const success = this.download(file.blob, file.filename);
            results.push({
                filename: file.filename,
                success: success
            });
            
            // 添加延迟，避免浏览器阻止多个下载
            if (i < files.length - 1) {
                await this._delay(delay);
            }
        }
        
        return results;
    }

    /**
     * 获取下载历史
     * @returns {Array} 下载历史记录
     */
    getHistory() {
        return [...this.downloadHistory];
    }

    /**
     * 清除下载历史
     */
    clearHistory() {
        this.downloadHistory = [];
    }

    /**
     * 获取文件扩展名
     * @param {string} filename - 文件名
     * @returns {string} 扩展名（不含点）
     * @private
     */
    _getFileExtension(filename) {
        const lastDot = filename.lastIndexOf('.');
        if (lastDot === -1) {
            return '';
        }
        return filename.substring(lastDot + 1).toLowerCase();
    }

    /**
     * 获取不含扩展名的文件名
     * @param {string} filename - 文件名
     * @returns {string} 不含扩展名的文件名
     * @private
     */
    _getFilenameWithoutExtension(filename) {
        const lastDot = filename.lastIndexOf('.');
        if (lastDot === -1) {
            return filename;
        }
        return filename.substring(0, lastDot);
    }

    /**
     * 获取方法的简短名称
     * @param {string} method - 方法名称
     * @returns {string} 简短名称
     * @private
     */
    _getMethodShortName(method) {
        const methodMap = {
            '简单拼接法': 'concat',
            'simpleConcat': 'concat',
            '偏移量注入法': 'offset',
            'offsetInjection': 'offset',
            '多段交织法': 'interleave',
            'multiSegmentInterleave': 'interleave',
            'ZIP注释法': 'zip',
            'zipCommentMethod': 'zip'
        };
        
        return methodMap[method] || 'disguised';
    }

    /**
     * 添加到下载历史
     * @param {object} record - 下载记录
     * @private
     */
    _addToHistory(record) {
        this.downloadHistory.unshift(record);
        
        // 限制历史记录大小
        if (this.downloadHistory.length > this.maxHistorySize) {
            this.downloadHistory = this.downloadHistory.slice(0, this.maxHistorySize);
        }
    }

    /**
     * 延迟函数
     * @param {number} ms - 延迟毫秒数
     * @returns {Promise}
     * @private
     */
    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 格式化文件大小
     * @param {number} bytes - 字节数
     * @returns {string} 格式化后的大小
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        const k = 1024;
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + units[i];
    }

    /**
     * 验证文件名是否安全
     * @param {string} filename - 文件名
     * @returns {boolean} 是否安全
     */
    isFilenameSafe(filename) {
        // 检查是否包含非法字符
        const illegalChars = /[<>:"/\\|?*\x00-\x1f]/g;
        return !illegalChars.test(filename);
    }

    /**
     * 清理文件名（移除非法字符）
     * @param {string} filename - 文件名
     * @returns {string} 清理后的文件名
     */
    sanitizeFilename(filename) {
        // 替换非法字符为下划线
        const illegalChars = /[<>:"/\\|?*\x00-\x1f]/g;
        return filename.replace(illegalChars, '_');
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DownloadManager;
}
