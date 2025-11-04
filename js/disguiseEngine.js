/**
 * 伪装引擎核心模块
 * 协调伪装过程，管理多种伪装方法，提供回退机制
 */

class DisguiseEngine {
  constructor() {
    // 初始化伪装方法实例
    this.disguiseMethods = new DisguiseMethods();
    
    // 初始化文件读取器
    this.fileReader = new CustomFileReader();
    
    // 方法尝试顺序（用于回退机制）
    this.methodOrder = [
      'simpleConcat',
      'offsetInjection',
      'multiSegmentInterleave',
      'zipCommentMethod'
    ];
    
    // 记录最后一次操作的详细信息
    this.lastOperation = null;
  }
  
  /**
   * 执行单次伪装操作
   * @param {File} sourceFile - 源文件对象
   * @param {File} coverImage - 伪装图像对象
   * @param {Object} options - 伪装选项
   * @param {string} options.method - 指定使用的伪装方法（可选）
   * @param {boolean} options.autoSelect - 是否自动选择最佳方法（默认true）
   * @returns {Promise<Object>} 伪装结果对象
   */
  async disguise(sourceFile, coverImage, options = {}) {
    const startTime = Date.now();
    
    try {
      // 验证输入
      if (!(sourceFile instanceof File)) {
        throw new Error('源文件必须是File对象');
      }
      
      if (!(coverImage instanceof File)) {
        throw new Error('伪装图像必须是File对象');
      }
      
      // 验证文件类型
      if (!this.fileReader.isImageFile(coverImage)) {
        throw new Error('伪装图像必须是有效的图像文件');
      }
      
      const isArchive = this.fileReader.isArchiveFile(sourceFile);
      const isVideo = this.fileReader.isVideoFile(sourceFile);
      
      if (!isArchive && !isVideo) {
        throw new Error('源文件必须是压缩文件或视频文件');
      }
      
      // 获取文件信息
      const sourceInfo = this.fileReader.getFileInfo(sourceFile);
      const imageInfo = this.fileReader.getFileInfo(coverImage);
      
      // 读取文件数据
      const sourceBuffer = await this.fileReader.readAsArrayBuffer(sourceFile);
      const imageBuffer = await this.fileReader.readAsArrayBuffer(coverImage);
      
      // 确定使用的方法
      let method = options.method;
      
      if (!method || options.autoSelect !== false) {
        method = await this.disguiseMethods.selectBestMethod(sourceFile, coverImage);
      }
      
      // 验证方法是否存在
      if (typeof this.disguiseMethods[method] !== 'function') {
        throw new Error(`未知的伪装方法: ${method}`);
      }
      
      // 执行伪装操作
      const disguisedBuffer = await this.disguiseMethods[method](imageBuffer, sourceBuffer);
      
      // 创建Blob对象
      const mimeType = imageInfo.type || 'image/png';
      const blob = new Blob([disguisedBuffer], { type: mimeType });
      
      // 生成伪装文件名
      const disguisedFilename = options.customFilename 
        ? `${options.customFilename}.${imageInfo.extension}`
        : this._generateDisguisedFilename(sourceInfo.name, imageInfo.extension);
      
      // 计算处理时间
      const processingTime = Date.now() - startTime;
      
      // 构建结果对象
      const result = {
        success: true,
        blob: blob,
        filename: disguisedFilename,
        method: method,
        methodDisplayName: this._getMethodDisplayName(method),
        originalSize: sourceBuffer.byteLength,
        imageSize: imageBuffer.byteLength,
        disguisedSize: disguisedBuffer.byteLength,
        sourceInfo: sourceInfo,
        imageInfo: imageInfo,
        processingTime: processingTime,
        timestamp: Date.now(),
        metadata: options.preserveMetadata ? {
          sourceLastModified: sourceFile.lastModified,
          sourceLastModifiedDate: new Date(sourceFile.lastModified).toISOString(),
          imageLastModified: coverImage.lastModified,
          imageLastModifiedDate: new Date(coverImage.lastModified).toISOString()
        } : null
      };
      
      // 记录操作信息
      this.lastOperation = result;
      
      return result;
      
    } catch (error) {
      logError('DisguiseEngine.disguise', error, {
        sourceFileName: sourceFile?.name,
        coverImageName: coverImage?.name,
        options: options
      });
      
      throw error;
    }
  }
  
  /**
   * 生成伪装文件名
   * @private
   * @param {string} sourceFilename - 源文件名
   * @param {string} imageExtension - 图像扩展名
   * @returns {string} 伪装文件名
   */
  _generateDisguisedFilename(sourceFilename, imageExtension) {
    // 移除源文件的扩展名
    const baseName = sourceFilename.replace(/\.[^.]+$/, '');
    
    // 使用图像扩展名
    const ext = imageExtension || 'png';
    
    return `${baseName}_disguised.${ext}`;
  }
  
  /**
   * 获取方法的显示名称
   * @private
   * @param {string} methodName - 方法名称
   * @returns {string} 显示名称
   */
  _getMethodDisplayName(methodName) {
    const methods = this.disguiseMethods.getAvailableMethods();
    const method = methods.find(m => m.name === methodName);
    return method ? method.displayName : methodName;
  }
  
  /**
   * 使用回退机制执行伪装操作
   * 如果一个方法失败，自动尝试其他方法
   * @param {File} sourceFile - 源文件对象
   * @param {File} coverImage - 伪装图像对象
   * @param {Object} options - 伪装选项
   * @returns {Promise<Object>} 伪装结果对象
   */
  async disguiseWithFallback(sourceFile, coverImage, options = {}) {
    const startTime = Date.now();
    const attemptLog = [];
    
    try {
      // 验证输入
      if (!(sourceFile instanceof File)) {
        throw new Error('源文件必须是File对象');
      }
      
      if (!(coverImage instanceof File)) {
        throw new Error('伪装图像必须是File对象');
      }
      
      // 确定方法尝试顺序
      let methodsToTry = [...this.methodOrder];
      
      // 如果指定了特定方法，将其放在首位
      if (options.method) {
        methodsToTry = methodsToTry.filter(m => m !== options.method);
        methodsToTry.unshift(options.method);
      } else {
        // 如果启用自动选择，将推荐方法放在首位
        try {
          const recommendedMethod = await this.disguiseMethods.selectBestMethod(
            sourceFile,
            coverImage
          );
          
          if (recommendedMethod) {
            methodsToTry = methodsToTry.filter(m => m !== recommendedMethod);
            methodsToTry.unshift(recommendedMethod);
          }
        } catch (selectError) {
          logError('DisguiseEngine.disguiseWithFallback', selectError, {
            context: '自动选择方法失败，使用默认顺序'
          });
        }
      }
      
      // 尝试每个方法
      for (let i = 0; i < methodsToTry.length; i++) {
        const method = methodsToTry[i];
        const attemptNumber = i + 1;
        
        try {
          console.log(`[尝试 ${attemptNumber}/${methodsToTry.length}] 使用方法: ${method}`);
          
          // 尝试使用当前方法进行伪装
          const result = await this.disguise(sourceFile, coverImage, {
            ...options,
            method: method,
            autoSelect: false
          });
          
          // 成功！记录尝试信息
          attemptLog.push({
            method: method,
            success: true,
            attemptNumber: attemptNumber
          });
          
          // 添加回退信息到结果
          result.fallbackInfo = {
            totalAttempts: attemptNumber,
            attemptLog: attemptLog,
            totalTime: Date.now() - startTime
          };
          
          console.log(`✓ 伪装成功！使用方法: ${method} (尝试 ${attemptNumber}/${methodsToTry.length})`);
          
          return result;
          
        } catch (error) {
          // 记录失败的尝试
          attemptLog.push({
            method: method,
            success: false,
            attemptNumber: attemptNumber,
            error: error.message
          });
          
          logError('DisguiseEngine.disguiseWithFallback', error, {
            method: method,
            attemptNumber: attemptNumber,
            totalMethods: methodsToTry.length,
            sourceFileName: sourceFile.name,
            coverImageName: coverImage.name
          });
          
          console.warn(`✗ 方法 ${method} 失败: ${error.message}`);
          
          // 如果这是最后一个方法，抛出错误
          if (i === methodsToTry.length - 1) {
            const finalError = new Error(
              `所有伪装方法都失败了。已尝试 ${methodsToTry.length} 种方法。`
            );
            
            finalError.attemptLog = attemptLog;
            finalError.lastError = error;
            
            throw finalError;
          }
          
          // 否则继续尝试下一个方法
          console.log(`→ 切换到下一个方法...`);
        }
      }
      
      // 理论上不应该到达这里
      throw new Error('未能完成伪装操作');
      
    } catch (error) {
      logError('DisguiseEngine.disguiseWithFallback', error, {
        sourceFileName: sourceFile?.name,
        coverImageName: coverImage?.name,
        attemptLog: attemptLog,
        totalTime: Date.now() - startTime
      });
      
      throw error;
    }
  }
  
  /**
   * 验证伪装文件的完整性和有效性
   * @param {Blob|ArrayBuffer} disguisedFile - 伪装后的文件
   * @param {Object} originalInfo - 原始文件信息
   * @param {number} originalInfo.sourceSize - 源文件大小
   * @param {number} originalInfo.imageSize - 图像文件大小
   * @param {string} originalInfo.imageFormat - 图像格式
   * @returns {Promise<Object>} 验证结果对象
   */
  async validateDisguisedFile(disguisedFile, originalInfo = {}) {
    const validationResult = {
      valid: true,
      errors: [],
      warnings: [],
      checks: {}
    };
    
    try {
      // 转换为ArrayBuffer（如果需要）
      let buffer;
      if (disguisedFile instanceof Blob) {
        buffer = await disguisedFile.arrayBuffer();
      } else if (disguisedFile instanceof ArrayBuffer) {
        buffer = disguisedFile;
      } else {
        validationResult.valid = false;
        validationResult.errors.push('伪装文件必须是Blob或ArrayBuffer类型');
        return validationResult;
      }
      
      // 检查1: 文件大小合理性
      const disguisedSize = buffer.byteLength;
      
      if (disguisedSize === 0) {
        validationResult.valid = false;
        validationResult.errors.push('伪装文件大小为0');
      } else {
        validationResult.checks.sizeCheck = {
          passed: true,
          disguisedSize: disguisedSize
        };
      }
      
      // 检查2: 文件大小应该大于等于原始图像大小
      if (originalInfo.imageSize) {
        if (disguisedSize < originalInfo.imageSize) {
          validationResult.valid = false;
          validationResult.errors.push(
            `伪装文件大小(${disguisedSize})小于原始图像大小(${originalInfo.imageSize})`
          );
        } else {
          validationResult.checks.imageSizeCheck = {
            passed: true,
            message: '伪装文件大小大于等于原始图像大小'
          };
        }
      }
      
      // 检查3: 文件大小应该包含源文件数据
      if (originalInfo.sourceSize && originalInfo.imageSize) {
        const expectedMinSize = originalInfo.imageSize + originalInfo.sourceSize;
        
        // 允许一些元数据开销（最多1KB）
        if (disguisedSize < expectedMinSize - 1024) {
          validationResult.valid = false;
          validationResult.errors.push(
            `伪装文件大小(${disguisedSize})小于预期最小大小(${expectedMinSize})`
          );
        } else if (disguisedSize > expectedMinSize + 10240) {
          // 如果超出预期太多（超过10KB），给出警告
          validationResult.warnings.push(
            `伪装文件大小(${disguisedSize})超出预期大小(${expectedMinSize})较多`
          );
        }
        
        validationResult.checks.totalSizeCheck = {
          passed: disguisedSize >= expectedMinSize - 1024,
          expectedMinSize: expectedMinSize,
          actualSize: disguisedSize
        };
      }
      
      // 检查4: 验证图像文件头（魔数）
      const view = new Uint8Array(buffer);
      
      if (view.length >= 4) {
        let imageFormatDetected = null;
        
        // PNG: 89 50 4E 47
        if (view[0] === 0x89 && view[1] === 0x50 && view[2] === 0x4E && view[3] === 0x47) {
          imageFormatDetected = 'png';
        }
        // JPEG: FF D8 FF
        else if (view[0] === 0xFF && view[1] === 0xD8 && view[2] === 0xFF) {
          imageFormatDetected = 'jpeg';
        }
        // GIF: 47 49 46 38
        else if (view[0] === 0x47 && view[1] === 0x49 && view[2] === 0x46 && view[3] === 0x38) {
          imageFormatDetected = 'gif';
        }
        // BMP: 42 4D
        else if (view[0] === 0x42 && view[1] === 0x4D) {
          imageFormatDetected = 'bmp';
        }
        
        if (imageFormatDetected) {
          validationResult.checks.imageHeaderCheck = {
            passed: true,
            detectedFormat: imageFormatDetected
          };
          
          // 如果提供了预期格式，验证是否匹配
          if (originalInfo.imageFormat && 
              originalInfo.imageFormat !== imageFormatDetected) {
            validationResult.warnings.push(
              `检测到的图像格式(${imageFormatDetected})与预期格式(${originalInfo.imageFormat})不匹配`
            );
          }
        } else {
          validationResult.valid = false;
          validationResult.errors.push('无法识别图像文件头，文件可能已损坏');
          validationResult.checks.imageHeaderCheck = {
            passed: false,
            message: '未检测到有效的图像文件头'
          };
        }
      } else {
        validationResult.valid = false;
        validationResult.errors.push('文件太小，无法验证图像文件头');
      }
      
      // 检查5: 验证图像可显示性（通过创建临时图像对象）
      if (disguisedFile instanceof Blob) {
        try {
          const canDisplay = await this._testImageDisplayability(disguisedFile);
          
          validationResult.checks.displayabilityCheck = {
            passed: canDisplay,
            message: canDisplay ? '图像可以正常显示' : '图像无法显示'
          };
          
          if (!canDisplay) {
            validationResult.warnings.push('伪装文件可能无法作为图像正常显示');
          }
        } catch (displayError) {
          validationResult.warnings.push(`无法测试图像显示性: ${displayError.message}`);
        }
      }
      
      // 汇总结果
      if (validationResult.errors.length > 0) {
        validationResult.valid = false;
      }
      
      return validationResult;
      
    } catch (error) {
      logError('DisguiseEngine.validateDisguisedFile', error, {
        originalInfo: originalInfo
      });
      
      validationResult.valid = false;
      validationResult.errors.push(`验证过程出错: ${error.message}`);
      
      return validationResult;
    }
  }
  
  /**
   * 测试图像是否可以显示
   * @private
   * @param {Blob} imageBlob - 图像Blob对象
   * @returns {Promise<boolean>} 是否可以显示
   */
  async _testImageDisplayability(imageBlob) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(imageBlob);
      
      // 设置超时（2秒）
      const timeout = setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(false);
      }, 2000);
      
      img.onload = () => {
        clearTimeout(timeout);
        URL.revokeObjectURL(url);
        resolve(true);
      };
      
      img.onerror = () => {
        clearTimeout(timeout);
        URL.revokeObjectURL(url);
        resolve(false);
      };
      
      img.src = url;
    });
  }
  
  /**
   * 获取所有可用的伪装方法列表
   * @returns {Array<Object>} 方法列表，包含名称、显示名称、描述等信息
   */
  getAvailableMethods() {
    return this.disguiseMethods.getAvailableMethods();
  }
  
  /**
   * 获取指定方法的详细信息
   * @param {string} methodName - 方法名称
   * @returns {Object|null} 方法信息对象，如果方法不存在返回null
   */
  getMethodInfo(methodName) {
    const methods = this.getAvailableMethods();
    return methods.find(m => m.name === methodName) || null;
  }
  
  /**
   * 检查指定方法是否可用
   * @param {string} methodName - 方法名称
   * @returns {boolean} 方法是否可用
   */
  isMethodAvailable(methodName) {
    return typeof this.disguiseMethods[methodName] === 'function';
  }
  
  /**
   * 获取推荐的伪装方法
   * @param {File} sourceFile - 源文件对象
   * @param {File} coverImage - 伪装图像对象
   * @returns {Promise<Object>} 推荐方法的详细信息
   */
  async getRecommendedMethod(sourceFile, coverImage) {
    try {
      const methodName = await this.disguiseMethods.selectBestMethod(
        sourceFile,
        coverImage
      );
      
      const methodInfo = this.getMethodInfo(methodName);
      
      if (methodInfo) {
        return {
          ...methodInfo,
          recommended: true,
          reason: this._getRecommendationReason(sourceFile, coverImage, methodName)
        };
      }
      
      return null;
    } catch (error) {
      logError('DisguiseEngine.getRecommendedMethod', error, {
        sourceFileName: sourceFile?.name,
        coverImageName: coverImage?.name
      });
      
      return null;
    }
  }
  
  /**
   * 获取推荐理由
   * @private
   * @param {File} sourceFile - 源文件对象
   * @param {File} coverImage - 伪装图像对象
   * @param {string} methodName - 推荐的方法名称
   * @returns {string} 推荐理由
   */
  _getRecommendationReason(sourceFile, coverImage, methodName) {
    const sourceExt = getFileExtension(sourceFile.name);
    const sourceSize = sourceFile.size;
    
    switch (methodName) {
      case 'zipCommentMethod':
        return 'ZIP文件格式最适合使用ZIP注释法，兼容性最好';
      
      case 'multiSegmentInterleave':
        return '小文件使用多段交织法可以提高隐蔽性';
      
      case 'offsetInjection':
        return '大文件使用偏移量注入法更可靠且性能更好';
      
      case 'simpleConcat':
        return '简单拼接法速度最快，适合大多数场景';
      
      default:
        return '根据文件特征自动选择的最佳方法';
    }
  }
  
  /**
   * 获取最后一次操作的信息
   * @returns {Object|null} 最后一次操作的结果对象
   */
  getLastOperation() {
    return this.lastOperation;
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DisguiseEngine;
}
