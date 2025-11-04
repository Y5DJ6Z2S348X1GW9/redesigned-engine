/**
 * 文件读取模块
 * 提供文件读取、验证和信息提取功能
 */

class CustomFileReader {
  constructor() {
    this.reader = null;
  }
  
  /**
   * 读取文件为ArrayBuffer
   * @param {File} file - 要读取的文件对象
   * @returns {Promise<ArrayBuffer>} 文件内容的ArrayBuffer
   */
  async readAsArrayBuffer(file) {
    if (!(file instanceof File)) {
      throw new Error('参数必须是File对象');
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        resolve(event.target.result);
      };
      
      reader.onerror = (event) => {
        reject(new Error(`文件读取失败: ${reader.error?.message || '未知错误'}`));
      };
      
      reader.onabort = () => {
        reject(new Error('文件读取被中止'));
      };
      
      try {
        reader.readAsArrayBuffer(file);
      } catch (error) {
        reject(new Error(`无法读取文件: ${error.message}`));
      }
    });
  }
  
  /**
   * 读取文件为DataURL（Base64编码）
   * @param {File} file - 要读取的文件对象
   * @returns {Promise<string>} 文件内容的DataURL字符串
   */
  async readAsDataURL(file) {
    if (!(file instanceof File)) {
      throw new Error('参数必须是File对象');
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        resolve(event.target.result);
      };
      
      reader.onerror = (event) => {
        reject(new Error(`文件读取失败: ${reader.error?.message || '未知错误'}`));
      };
      
      reader.onabort = () => {
        reject(new Error('文件读取被中止'));
      };
      
      try {
        reader.readAsDataURL(file);
      } catch (error) {
        reject(new Error(`无法读取文件: ${error.message}`));
      }
    });
  }
  
  /**
   * 获取文件信息
   * @param {File} file - 文件对象
   * @returns {Object} 文件信息对象
   */
  getFileInfo(file) {
    if (!(file instanceof File)) {
      throw new Error('参数必须是File对象');
    }
    
    return {
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      extension: this._extractExtension(file.name),
      lastModified: file.lastModified,
      lastModifiedDate: new Date(file.lastModified)
    };
  }
  
  /**
   * 验证文件类型
   * @param {File} file - 文件对象
   * @param {Array<string>} allowedTypes - 允许的文件类型数组（MIME类型或扩展名）
   * @returns {boolean} 是否为允许的类型
   */
  validateFileType(file, allowedTypes) {
    if (!(file instanceof File)) {
      throw new Error('参数必须是File对象');
    }
    
    if (!Array.isArray(allowedTypes) || allowedTypes.length === 0) {
      return true; // 如果没有限制，则允许所有类型
    }
    
    const fileInfo = this.getFileInfo(file);
    const fileType = fileInfo.type.toLowerCase();
    const fileExtension = fileInfo.extension.toLowerCase();
    
    // 检查MIME类型或扩展名是否匹配
    return allowedTypes.some(allowedType => {
      const allowed = allowedType.toLowerCase();
      
      // 支持通配符，如 "image/*"
      if (allowed.includes('*')) {
        const pattern = allowed.replace('*', '.*');
        const regex = new RegExp(`^${pattern}$`);
        return regex.test(fileType);
      }
      
      // 精确匹配MIME类型或扩展名
      return fileType === allowed || fileExtension === allowed || `.${fileExtension}` === allowed;
    });
  }
  
  /**
   * 检测文件是否为图像
   * @param {File} file - 文件对象
   * @returns {boolean} 是否为图像文件
   */
  isImageFile(file) {
    const imageTypes = ['image/*', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'];
    return this.validateFileType(file, imageTypes);
  }
  
  /**
   * 检测文件是否为压缩文件
   * @param {File} file - 文件对象
   * @returns {boolean} 是否为压缩文件
   */
  isArchiveFile(file) {
    const archiveTypes = [
      'application/zip',
      'application/x-rar-compressed',
      'application/x-7z-compressed',
      'application/x-tar',
      'application/gzip',
      'application/x-bzip2',
      'application/x-xz',
      'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'
    ];
    return this.validateFileType(file, archiveTypes);
  }
  
  /**
   * 检测文件是否为视频文件
   * @param {File} file - 文件对象
   * @returns {boolean} 是否为视频文件
   */
  isVideoFile(file) {
    const videoTypes = [
      'video/*',
      'mp4', 'avi', 'mkv', 'mov', 'flv', 'wmv', 'webm', 'm4v', 'mpg', 'mpeg'
    ];
    return this.validateFileType(file, videoTypes);
  }
  
  /**
   * 通过读取文件头部字节检测真实文件类型（魔数检测）
   * @param {File} file - 文件对象
   * @returns {Promise<string>} 检测到的文件类型
   */
  async detectFileTypeByMagicNumber(file) {
    if (!(file instanceof File)) {
      throw new Error('参数必须是File对象');
    }
    
    // 只读取前16个字节用于检测
    const headerSize = 16;
    const blob = file.slice(0, headerSize);
    
    try {
      const arrayBuffer = await this.readAsArrayBuffer(new File([blob], 'header'));
      const bytes = new Uint8Array(arrayBuffer);
      
      // 检测常见文件格式的魔数
      const magicNumbers = {
        // 图像格式
        'image/png': [0x89, 0x50, 0x4E, 0x47],
        'image/jpeg': [0xFF, 0xD8, 0xFF],
        'image/gif': [0x47, 0x49, 0x46, 0x38],
        'image/bmp': [0x42, 0x4D],
        'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF (需要进一步检查)
        
        // 压缩格式
        'application/zip': [0x50, 0x4B, 0x03, 0x04],
        'application/x-rar-compressed': [0x52, 0x61, 0x72, 0x21],
        'application/x-7z-compressed': [0x37, 0x7A, 0xBC, 0xAF],
        'application/gzip': [0x1F, 0x8B],
        'application/x-bzip2': [0x42, 0x5A, 0x68],
        
        // 视频格式
        'video/mp4': [0x00, 0x00, 0x00], // ftyp (需要进一步检查)
        'video/x-msvideo': [0x52, 0x49, 0x46, 0x46], // RIFF AVI
        'video/x-matroska': [0x1A, 0x45, 0xDF, 0xA3]
      };
      
      // 检查每种格式的魔数
      for (const [mimeType, magic] of Object.entries(magicNumbers)) {
        if (this._matchesMagicNumber(bytes, magic)) {
          return mimeType;
        }
      }
      
      return 'application/octet-stream'; // 未知类型
    } catch (error) {
      console.warn('魔数检测失败:', error);
      return file.type || 'application/octet-stream';
    }
  }
  
  /**
   * 检查字节数组是否匹配魔数
   * @private
   */
  _matchesMagicNumber(bytes, magic) {
    if (bytes.length < magic.length) {
      return false;
    }
    
    for (let i = 0; i < magic.length; i++) {
      if (bytes[i] !== magic[i]) {
        return false;
      }
    }
    
    return true;
  }
  
  /**
   * 从文件名提取扩展名
   * @private
   */
  _extractExtension(filename) {
    if (!filename || typeof filename !== 'string') {
      return '';
    }
    
    const lastDotIndex = filename.lastIndexOf('.');
    
    if (lastDotIndex === -1 || lastDotIndex === 0 || lastDotIndex === filename.length - 1) {
      return '';
    }
    
    return filename.slice(lastDotIndex + 1).toLowerCase();
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomFileReader;
}
