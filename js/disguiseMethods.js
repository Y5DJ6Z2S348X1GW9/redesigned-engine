/**
 * 伪装方法模块
 * 实现多种文件伪装技术
 */

class DisguiseMethods {
  constructor() {
    // 定义图像格式的结束标记
    this.imageEndMarkers = {
      png: [0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82], // PNG IEND chunk
      jpeg: [0xFF, 0xD9], // JPEG EOI marker
      gif: [0x00, 0x3B], // GIF trailer
      bmp: [] // BMP没有明确的结束标记
    };
    
    // ZIP文件签名
    this.zipSignatures = {
      localFileHeader: [0x50, 0x4B, 0x03, 0x04],
      centralDirectory: [0x50, 0x4B, 0x01, 0x02],
      endOfCentralDirectory: [0x50, 0x4B, 0x05, 0x06]
    };
    
    // 伪装标记
    this.disguiseMarker = '<<<FILE_DISGUISE_MARKER>>>';
  }
  
  /**
   * 检测图像格式
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @returns {string} 图像格式 ('png', 'jpeg', 'gif', 'bmp', 'unknown')
   */
  detectImageFormat(imageBuffer) {
    const view = new Uint8Array(imageBuffer);
    
    if (view.length < 4) {
      return 'unknown';
    }
    
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (view[0] === 0x89 && view[1] === 0x50 && view[2] === 0x4E && view[3] === 0x47) {
      return 'png';
    }
    
    // JPEG: FF D8 FF
    if (view[0] === 0xFF && view[1] === 0xD8 && view[2] === 0xFF) {
      return 'jpeg';
    }
    
    // GIF: 47 49 46 38
    if (view[0] === 0x47 && view[1] === 0x49 && view[2] === 0x46 && view[3] === 0x38) {
      return 'gif';
    }
    
    // BMP: 42 4D
    if (view[0] === 0x42 && view[1] === 0x4D) {
      return 'bmp';
    }
    
    return 'unknown';
  }
  
  /**
   * 检测是否为ZIP文件
   * @param {ArrayBuffer} buffer - 文件数据
   * @returns {boolean} 是否为ZIP文件
   */
  isZipFile(buffer) {
    const signature = this.zipSignatures.localFileHeader;
    const position = findByteSequence(buffer, signature);
    return position !== -1;
  }

  /**
   * 方法1: 简单拼接法
   * 在图像结束标记后直接拼接源文件数据
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @param {ArrayBuffer} sourceBuffer - 源文件数据
   * @returns {Promise<ArrayBuffer>} 伪装后的文件数据
   */
  async simpleConcat(imageBuffer, sourceBuffer) {
    try {
      // 检测图像格式
      const format = this.detectImageFormat(imageBuffer);
      
      if (format === 'unknown') {
        throw new Error('不支持的图像格式');
      }
      
      // 获取对应格式的结束标记
      const endMarker = this.imageEndMarkers[format];
      
      let endMarkerPosition = -1;
      
      // 如果有结束标记，查找其位置
      if (endMarker && endMarker.length > 0) {
        endMarkerPosition = findByteSequence(imageBuffer, endMarker);
      }
      
      // 创建元数据
      const metadata = {
        method: 'simpleConcat',
        format: format,
        originalSize: sourceBuffer.byteLength,
        imageSize: imageBuffer.byteLength,
        endMarkerFound: endMarkerPosition !== -1,
        endMarkerPosition: endMarkerPosition,
        timestamp: Date.now()
      };
      
      // 将元数据转换为JSON字符串，然后转换为ArrayBuffer
      const metadataStr = JSON.stringify(metadata);
      const encoder = new TextEncoder();
      const metadataBytes = encoder.encode(metadataStr);
      const metadataBuffer = metadataBytes.buffer.slice(
        metadataBytes.byteOffset,
        metadataBytes.byteOffset + metadataBytes.byteLength
      );
      
      // 创建分隔标记
      const markerBytes = encoder.encode(this.disguiseMarker);
      const markerBuffer = markerBytes.buffer.slice(
        markerBytes.byteOffset,
        markerBytes.byteOffset + markerBytes.byteLength
      );
      
      // 简单拼接法：完整图像 + 标记 + 元数据 + 标记 + 源文件
      // 图像查看器会在遇到结束标记后停止解析，忽略后面的数据
      // 压缩/视频软件会从文件中找到自己的文件头并正常解析
      const result = concatBuffers([
        imageBuffer,
        markerBuffer,
        metadataBuffer,
        markerBuffer,
        sourceBuffer
      ]);
      
      return result;
    } catch (error) {
      logError('DisguiseMethods.simpleConcat', error, {
        imageSize: imageBuffer.byteLength,
        sourceSize: sourceBuffer.byteLength
      });
      throw error;
    }
  }
  
  /**
   * 方法2: 偏移量注入法
   * 在图像元数据中注入偏移量信息
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @param {ArrayBuffer} sourceBuffer - 源文件数据
   * @returns {Promise<ArrayBuffer>} 伪装后的文件数据
   */
  async offsetInjection(imageBuffer, sourceBuffer) {
    try {
      const format = this.detectImageFormat(imageBuffer);
      
      if (format === 'unknown') {
        throw new Error('不支持的图像格式');
      }
      
      // 计算偏移量（图像数据结束位置）
      const offset = imageBuffer.byteLength;
      
      // 创建包含偏移量的元数据
      const metadata = {
        method: 'offsetInjection',
        offset: offset,
        originalSize: sourceBuffer.byteLength,
        imageSize: imageBuffer.byteLength,
        timestamp: Date.now()
      };
      
      // 计算校验和（简单的字节和）
      const sourceView = new Uint8Array(sourceBuffer);
      let checksum = 0;
      for (let i = 0; i < sourceView.length; i++) {
        checksum = (checksum + sourceView[i]) & 0xFFFFFFFF;
      }
      metadata.checksum = checksum;
      
      // 将元数据转换为ArrayBuffer
      const metadataStr = JSON.stringify(metadata);
      const encoder = new TextEncoder();
      const metadataBytes = encoder.encode(metadataStr);
      const metadataBuffer = metadataBytes.buffer.slice(
        metadataBytes.byteOffset,
        metadataBytes.byteOffset + metadataBytes.byteLength
      );
      
      // 创建标记
      const markerBytes = encoder.encode(this.disguiseMarker);
      const markerBuffer = markerBytes.buffer.slice(
        markerBytes.byteOffset,
        markerBytes.byteOffset + markerBytes.byteLength
      );
      
      // 拼接：图像 + 标记 + 元数据 + 标记 + 源文件
      const result = concatBuffers([
        imageBuffer,
        markerBuffer,
        metadataBuffer,
        markerBuffer,
        sourceBuffer
      ]);
      
      return result;
    } catch (error) {
      logError('DisguiseMethods.offsetInjection', error, {
        imageSize: imageBuffer.byteLength,
        sourceSize: sourceBuffer.byteLength
      });
      throw error;
    }
  }

  /**
   * 分析图像结构找到安全的插入位置
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @param {string} format - 图像格式
   * @returns {Array<number>} 安全插入位置数组
   */
  findSafeInsertionPositions(imageBuffer, format) {
    const positions = [];
    const imageView = new Uint8Array(imageBuffer);
    
    // 对于PNG格式，可以在各个chunk之间插入
    if (format === 'png') {
      // PNG文件结构：8字节签名 + 多个chunk
      // 每个chunk：4字节长度 + 4字节类型 + 数据 + 4字节CRC
      let offset = 8; // 跳过PNG签名
      
      while (offset < imageView.length - 12) {
        // 读取chunk长度
        const chunkLength = new DataView(imageBuffer, offset).getUint32(0, false);
        
        // chunk总大小 = 4(长度) + 4(类型) + 数据长度 + 4(CRC)
        const chunkTotalSize = 12 + chunkLength;
        
        // 在chunk之后是安全的插入位置
        const insertPos = offset + chunkTotalSize;
        
        if (insertPos < imageView.length) {
          positions.push(insertPos);
        }
        
        offset += chunkTotalSize;
        
        // 如果已经找到足够的位置，停止搜索
        if (positions.length >= 5) {
          break;
        }
      }
    }
    
    // 对于JPEG格式，可以在各个段之间插入
    if (format === 'jpeg') {
      let offset = 2; // 跳过SOI标记 (FF D8)
      
      while (offset < imageView.length - 4) {
        // JPEG段标记以0xFF开始
        if (imageView[offset] === 0xFF && imageView[offset + 1] !== 0x00) {
          const marker = imageView[offset + 1];
          
          // 跳过填充字节
          if (marker === 0xFF) {
            offset++;
            continue;
          }
          
          // EOI标记，停止
          if (marker === 0xD9) {
            break;
          }
          
          // 某些标记没有长度字段
          if (marker === 0xD0 || marker === 0xD1 || marker === 0xD2 || 
              marker === 0xD3 || marker === 0xD4 || marker === 0xD5 || 
              marker === 0xD6 || marker === 0xD7 || marker === 0xD8) {
            offset += 2;
            continue;
          }
          
          // 读取段长度（包括长度字段本身）
          if (offset + 3 < imageView.length) {
            const segmentLength = new DataView(imageBuffer, offset + 2).getUint16(0, false);
            const insertPos = offset + 2 + segmentLength;
            
            if (insertPos < imageView.length) {
              positions.push(insertPos);
            }
            
            offset += 2 + segmentLength;
            
            // 如果已经找到足够的位置，停止搜索
            if (positions.length >= 5) {
              break;
            }
          } else {
            break;
          }
        } else {
          offset++;
        }
      }
    }
    
    // 如果没有找到安全位置，或者是其他格式，使用图像末尾
    if (positions.length === 0) {
      positions.push(imageBuffer.byteLength);
    }
    
    return positions;
  }
  
  /**
   * 将源文件分段
   * @param {ArrayBuffer} sourceBuffer - 源文件数据
   * @param {number} segmentCount - 分段数量
   * @returns {Array<ArrayBuffer>} 分段数组
   */
  splitIntoSegments(sourceBuffer, segmentCount) {
    const segments = [];
    const totalSize = sourceBuffer.byteLength;
    
    // 如果文件太小或只需要一段，不分段
    if (totalSize < 1024 || segmentCount <= 1) {
      return [sourceBuffer];
    }
    
    // 计算每段的大小
    const segmentSize = Math.ceil(totalSize / segmentCount);
    
    for (let i = 0; i < segmentCount; i++) {
      const start = i * segmentSize;
      const end = Math.min(start + segmentSize, totalSize);
      
      if (start < totalSize) {
        const segment = sourceBuffer.slice(start, end);
        segments.push(segment);
      }
    }
    
    return segments;
  }

  /**
   * 方法3: 多段交织法
   * 将源文件分段插入图像数据中
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @param {ArrayBuffer} sourceBuffer - 源文件数据
   * @returns {Promise<ArrayBuffer>} 伪装后的文件数据
   */
  async multiSegmentInterleave(imageBuffer, sourceBuffer) {
    try {
      const format = this.detectImageFormat(imageBuffer);
      
      if (format === 'unknown') {
        throw new Error('不支持的图像格式');
      }
      
      // 分析图像结构，找到安全的插入位置
      const safePositions = this.findSafeInsertionPositions(imageBuffer, format);
      
      // 根据安全位置数量决定分段数
      // 为了保持图像完整性，最多使用3个插入位置
      const maxSegments = Math.min(safePositions.length, 3);
      
      // 将源文件分段
      const segments = this.splitIntoSegments(sourceBuffer, maxSegments);
      
      // 构建结果：从图像开始，逐步插入数据段
      let result = imageBuffer;
      let cumulativeOffset = 0; // 累计偏移量
      const insertionRecords = [];
      
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        const insertPos = safePositions[i] + cumulativeOffset;
        
        // 在指定位置插入数据段
        result = insertAt(result, segment, insertPos);
        
        // 记录插入信息
        insertionRecords.push({
          index: i,
          originalPosition: safePositions[i],
          actualPosition: insertPos,
          size: segment.byteLength
        });
        
        // 更新累计偏移量
        cumulativeOffset += segment.byteLength;
      }
      
      // 创建索引表
      const indexTable = {
        method: 'multiSegmentInterleave',
        format: format,
        imageSize: imageBuffer.byteLength,
        totalSize: sourceBuffer.byteLength,
        segmentCount: segments.length,
        segments: insertionRecords,
        timestamp: Date.now()
      };
      
      // 将索引表转换为ArrayBuffer
      const indexStr = JSON.stringify(indexTable);
      const encoder = new TextEncoder();
      const indexBytes = encoder.encode(indexStr);
      const indexBuffer = indexBytes.buffer.slice(
        indexBytes.byteOffset,
        indexBytes.byteOffset + indexBytes.byteLength
      );
      
      // 创建标记
      const markerBytes = encoder.encode(this.disguiseMarker);
      const markerBuffer = markerBytes.buffer.slice(
        markerBytes.byteOffset,
        markerBytes.byteOffset + markerBytes.byteLength
      );
      
      // 在文件末尾添加索引表：标记 + 索引表 + 标记
      result = concatBuffers([
        result,
        markerBuffer,
        indexBuffer,
        markerBuffer
      ]);
      
      return result;
    } catch (error) {
      logError('DisguiseMethods.multiSegmentInterleave', error, {
        imageSize: imageBuffer.byteLength,
        sourceSize: sourceBuffer.byteLength
      });
      throw error;
    }
  }
  
  /**
   * 方法4: ZIP注释法
   * 利用ZIP格式特性，将图像数据添加到ZIP文件开头
   * @param {ArrayBuffer} imageBuffer - 图像数据
   * @param {ArrayBuffer} sourceBuffer - 源文件数据（必须是ZIP格式）
   * @returns {Promise<ArrayBuffer>} 伪装后的文件数据
   */
  async zipCommentMethod(imageBuffer, sourceBuffer) {
    try {
      // 验证源文件是否为ZIP格式
      if (!this.isZipFile(sourceBuffer)) {
        throw new Error('源文件不是ZIP格式，无法使用ZIP注释法');
      }
      
      const sourceView = new Uint8Array(sourceBuffer);
      
      // 查找ZIP的End of Central Directory (EOCD)记录
      const eocdSignature = this.zipSignatures.endOfCentralDirectory;
      let eocdPosition = -1;
      
      // 从文件末尾向前搜索EOCD（最多搜索64KB）
      const searchStart = Math.max(0, sourceView.length - 65536);
      for (let i = sourceView.length - 22; i >= searchStart; i--) {
        if (sourceView[i] === eocdSignature[0] &&
            sourceView[i + 1] === eocdSignature[1] &&
            sourceView[i + 2] === eocdSignature[2] &&
            sourceView[i + 3] === eocdSignature[3]) {
          eocdPosition = i;
          break;
        }
      }
      
      if (eocdPosition === -1) {
        throw new Error('无法找到ZIP的EOCD记录');
      }
      
      // 读取EOCD中的中央目录偏移量（字节16-19）
      const cdOffsetBytes = sourceView.slice(eocdPosition + 16, eocdPosition + 20);
      const cdOffset = new DataView(cdOffsetBytes.buffer, cdOffsetBytes.byteOffset).getUint32(0, true);
      
      // 计算新的偏移量（加上图像大小）
      const imageSize = imageBuffer.byteLength;
      const newCdOffset = cdOffset + imageSize;
      
      // 创建修改后的ZIP数据
      const modifiedZip = new Uint8Array(sourceBuffer.byteLength);
      modifiedZip.set(sourceView);
      
      // 更新EOCD中的中央目录偏移量
      const dataView = new DataView(modifiedZip.buffer, modifiedZip.byteOffset);
      dataView.setUint32(eocdPosition + 16, newCdOffset, true);
      
      // 查找所有中央目录记录并更新本地文件头偏移量
      const cdSignature = this.zipSignatures.centralDirectory;
      
      for (let i = 0; i < sourceView.length - 4; i++) {
        if (sourceView[i] === cdSignature[0] &&
            sourceView[i + 1] === cdSignature[1] &&
            sourceView[i + 2] === cdSignature[2] &&
            sourceView[i + 3] === cdSignature[3]) {
          // 读取本地文件头偏移量（字节42-45）
          const lfhOffsetBytes = sourceView.slice(i + 42, i + 46);
          const lfhOffset = new DataView(lfhOffsetBytes.buffer, lfhOffsetBytes.byteOffset).getUint32(0, true);
          
          // 更新偏移量
          const newLfhOffset = lfhOffset + imageSize;
          const cdDataView = new DataView(modifiedZip.buffer, modifiedZip.byteOffset);
          cdDataView.setUint32(i + 42, newLfhOffset, true);
        }
      }
      
      // 拼接：图像 + 修改后的ZIP
      const result = concatBuffers([
        imageBuffer,
        modifiedZip.buffer
      ]);
      
      return result;
    } catch (error) {
      logError('DisguiseMethods.zipCommentMethod', error, {
        imageSize: imageBuffer.byteLength,
        sourceSize: sourceBuffer.byteLength
      });
      throw error;
    }
  }

  /**
   * 自动选择最佳伪装方法
   * @param {File} sourceFile - 源文件对象
   * @param {File} coverImage - 伪装图像对象
   * @returns {Promise<string>} 推荐的方法名称
   */
  async selectBestMethod(sourceFile, coverImage) {
    try {
      // 获取文件扩展名
      const sourceExt = getFileExtension(sourceFile.name);
      const imageExt = getFileExtension(coverImage.name);
      
      // 如果是ZIP文件，优先使用ZIP注释法
      if (sourceExt === 'zip') {
        return 'zipCommentMethod';
      }
      
      // 对于其他压缩格式和视频文件，根据文件大小和图像格式选择方法
      const compressFormats = ['rar', '7z', 'tar', 'gz', 'bz2', 'xz'];
      const videoFormats = ['mp4', 'avi', 'mkv', 'mov', 'flv', 'wmv', 'webm', 'm4v', 'mpg', 'mpeg'];
      
      if (compressFormats.includes(sourceExt) || videoFormats.includes(sourceExt)) {
        // 对于PNG/JPEG格式的图像，如果文件较小，可以考虑使用多段交织法
        if ((imageExt === 'png' || imageExt === 'jpg' || imageExt === 'jpeg') && 
            sourceFile.size < 5 * 1024 * 1024) { // 小于5MB
          // 小文件可以使用多段交织法，提高隐蔽性
          return 'multiSegmentInterleave';
        }
        
        // 对于大文件，使用偏移量注入法（更可靠）
        if (sourceFile.size > 10 * 1024 * 1024) { // 大于10MB
          return 'offsetInjection';
        }
        
        // 默认使用简单拼接法（最快）
        return 'simpleConcat';
      }
      
      // 默认方法
      return 'simpleConcat';
    } catch (error) {
      logError('DisguiseMethods.selectBestMethod', error, {
        sourceFileName: sourceFile.name,
        sourceFileSize: sourceFile.size,
        coverImageName: coverImage.name
      });
      
      // 出错时返回最可靠的方法
      return 'simpleConcat';
    }
  }
  
  /**
   * 获取所有可用的伪装方法
   * @returns {Array<Object>} 方法列表
   */
  getAvailableMethods() {
    return [
      {
        name: 'simpleConcat',
        displayName: '简单拼接法',
        description: '在图像结束标记后直接拼接源文件数据',
        suitable: ['所有格式'],
        speed: '快',
        reliability: '高'
      },
      {
        name: 'offsetInjection',
        displayName: '偏移量注入法',
        description: '在图像元数据中注入偏移量信息',
        suitable: ['所有格式'],
        speed: '快',
        reliability: '很高'
      },
      {
        name: 'multiSegmentInterleave',
        displayName: '多段交织法',
        description: '将源文件分段插入图像数据中',
        suitable: ['所有格式'],
        speed: '中',
        reliability: '高'
      },
      {
        name: 'zipCommentMethod',
        displayName: 'ZIP注释法',
        description: '利用ZIP格式特性进行伪装',
        suitable: ['ZIP文件'],
        speed: '中',
        reliability: '很高'
      }
    ];
  }
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DisguiseMethods;
}
