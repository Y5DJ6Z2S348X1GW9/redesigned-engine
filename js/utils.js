/**
 * 通用工具函数模块
 * 提供文件处理、格式化和日志记录等通用功能
 */

/**
 * 格式化文件大小为人类可读的格式
 * @param {number} bytes - 文件大小（字节）
 * @param {number} decimals - 小数位数，默认为2
 * @returns {string} 格式化后的文件大小字符串
 */
function formatFileSize(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  if (bytes < 0) return 'Invalid size';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * 从文件名中提取扩展名
 * @param {string} filename - 文件名
 * @returns {string} 文件扩展名（小写，不含点号）
 */
function getFileExtension(filename) {
  if (!filename || typeof filename !== 'string') {
    return '';
  }
  
  const lastDotIndex = filename.lastIndexOf('.');
  
  if (lastDotIndex === -1 || lastDotIndex === 0 || lastDotIndex === filename.length - 1) {
    return '';
  }
  
  return filename.slice(lastDotIndex + 1).toLowerCase();
}

/**
 * 根据文件扩展名检测MIME类型
 * @param {string} filename - 文件名
 * @returns {string} MIME类型
 */
function detectMimeType(filename) {
  const extension = getFileExtension(filename);
  
  const mimeTypes = {
    // 图像格式
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'bmp': 'image/bmp',
    'webp': 'image/webp',
    'svg': 'image/svg+xml',
    'ico': 'image/x-icon',
    
    // 压缩格式
    'zip': 'application/zip',
    'rar': 'application/x-rar-compressed',
    '7z': 'application/x-7z-compressed',
    'tar': 'application/x-tar',
    'gz': 'application/gzip',
    'bz2': 'application/x-bzip2',
    'xz': 'application/x-xz',
    
    // 视频格式
    'mp4': 'video/mp4',
    'avi': 'video/x-msvideo',
    'mkv': 'video/x-matroska',
    'mov': 'video/quicktime',
    'flv': 'video/x-flv',
    'wmv': 'video/x-ms-wmv',
    'webm': 'video/webm',
    'm4v': 'video/x-m4v',
    'mpg': 'video/mpeg',
    'mpeg': 'video/mpeg',
    
    // 其他常见格式
    'pdf': 'application/pdf',
    'txt': 'text/plain',
    'json': 'application/json',
    'xml': 'application/xml'
  };
  
  return mimeTypes[extension] || 'application/octet-stream';
}

/**
 * 记录错误日志
 * @param {string} context - 错误上下文（模块或功能名称）
 * @param {Error|string} error - 错误对象或错误消息
 * @param {object} additionalInfo - 额外的调试信息
 */
function logError(context, error, additionalInfo = {}) {
  const timestamp = new Date().toISOString();
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : '';
  
  const logEntry = {
    timestamp,
    context,
    message: errorMessage,
    stack: errorStack,
    ...additionalInfo
  };
  
  // 在开发环境中输出到控制台
  console.error(`[${timestamp}] [${context}] ${errorMessage}`, logEntry);
  
  // 可以扩展为发送到日志服务或存储到本地
  // 例如：存储到 localStorage 用于调试
  try {
    const logs = JSON.parse(localStorage.getItem('errorLogs') || '[]');
    logs.push(logEntry);
    
    // 只保留最近100条日志
    if (logs.length > 100) {
      logs.shift();
    }
    
    localStorage.setItem('errorLogs', JSON.stringify(logs));
  } catch (storageError) {
    console.warn('无法存储错误日志到localStorage:', storageError);
  }
}

/**
 * 清除错误日志
 */
function clearErrorLogs() {
  try {
    localStorage.removeItem('errorLogs');
  } catch (error) {
    console.warn('无法清除错误日志:', error);
  }
}

/**
 * 获取所有错误日志
 * @returns {Array} 错误日志数组
 */
function getErrorLogs() {
  try {
    return JSON.parse(localStorage.getItem('errorLogs') || '[]');
  } catch (error) {
    console.warn('无法读取错误日志:', error);
    return [];
  }
}

// 导出函数
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatFileSize,
    getFileExtension,
    detectMimeType,
    logError,
    clearErrorLogs,
    getErrorLogs
  };
}
