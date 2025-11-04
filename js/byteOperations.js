/**
 * 字节操作模块
 * 提供底层字节和ArrayBuffer操作功能
 */

/**
 * 合并多个ArrayBuffer
 * @param {Array<ArrayBuffer>} buffers - 要合并的ArrayBuffer数组
 * @returns {ArrayBuffer} 合并后的ArrayBuffer
 */
function concatBuffers(buffers) {
  if (!Array.isArray(buffers) || buffers.length === 0) {
    return new ArrayBuffer(0);
  }
  
  // 过滤掉无效的buffer
  const validBuffers = buffers.filter(buffer => buffer instanceof ArrayBuffer);
  
  if (validBuffers.length === 0) {
    return new ArrayBuffer(0);
  }
  
  // 计算总长度
  const totalLength = validBuffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
  
  // 创建新的ArrayBuffer
  const result = new ArrayBuffer(totalLength);
  const resultView = new Uint8Array(result);
  
  // 复制所有buffer
  let offset = 0;
  for (const buffer of validBuffers) {
    const view = new Uint8Array(buffer);
    resultView.set(view, offset);
    offset += buffer.byteLength;
  }
  
  return result;
}

/**
 * 在指定位置插入数据
 * @param {ArrayBuffer} buffer - 原始ArrayBuffer
 * @param {ArrayBuffer} data - 要插入的数据
 * @param {number} offset - 插入位置（字节偏移量）
 * @returns {ArrayBuffer} 插入数据后的新ArrayBuffer
 */
function insertAt(buffer, data, offset) {
  if (!(buffer instanceof ArrayBuffer) || !(data instanceof ArrayBuffer)) {
    throw new Error('buffer和data必须是ArrayBuffer类型');
  }
  
  if (offset < 0 || offset > buffer.byteLength) {
    throw new Error(`偏移量${offset}超出范围[0, ${buffer.byteLength}]`);
  }
  
  // 创建三个部分：前部分、插入数据、后部分
  const before = buffer.slice(0, offset);
  const after = buffer.slice(offset);
  
  return concatBuffers([before, data, after]);
}

/**
 * 提取子缓冲区
 * @param {ArrayBuffer} buffer - 原始ArrayBuffer
 * @param {number} start - 起始位置（字节偏移量）
 * @param {number} length - 提取长度（字节数），如果为负数或省略则提取到末尾
 * @returns {ArrayBuffer} 提取的子ArrayBuffer
 */
function extractSubBuffer(buffer, start, length = -1) {
  if (!(buffer instanceof ArrayBuffer)) {
    throw new Error('buffer必须是ArrayBuffer类型');
  }
  
  if (start < 0 || start > buffer.byteLength) {
    throw new Error(`起始位置${start}超出范围[0, ${buffer.byteLength}]`);
  }
  
  // 如果length为负数或未指定，提取到末尾
  const end = (length < 0) ? buffer.byteLength : Math.min(start + length, buffer.byteLength);
  
  if (end < start) {
    throw new Error('结束位置不能小于起始位置');
  }
  
  return buffer.slice(start, end);
}

/**
 * 在ArrayBuffer中查找字节序列
 * @param {ArrayBuffer} buffer - 要搜索的ArrayBuffer
 * @param {Array<number>|Uint8Array} sequence - 要查找的字节序列
 * @returns {number} 找到的位置（字节偏移量），未找到返回-1
 */
function findByteSequence(buffer, sequence) {
  if (!(buffer instanceof ArrayBuffer)) {
    throw new Error('buffer必须是ArrayBuffer类型');
  }
  
  const view = new Uint8Array(buffer);
  const searchArray = sequence instanceof Uint8Array ? sequence : new Uint8Array(sequence);
  
  if (searchArray.length === 0) {
    return -1;
  }
  
  if (searchArray.length > view.length) {
    return -1;
  }
  
  // 使用简单的字符串匹配算法
  for (let i = 0; i <= view.length - searchArray.length; i++) {
    let found = true;
    
    for (let j = 0; j < searchArray.length; j++) {
      if (view[i + j] !== searchArray[j]) {
        found = false;
        break;
      }
    }
    
    if (found) {
      return i;
    }
  }
  
  return -1;
}

/**
 * 创建带标记的缓冲区
 * 在图像缓冲区和源文件缓冲区之间添加分隔标记
 * @param {ArrayBuffer} imageBuffer - 图像数据
 * @param {ArrayBuffer} sourceBuffer - 源文件数据
 * @param {string} marker - 标记字符串，默认为特殊标记
 * @returns {ArrayBuffer} 带标记的合并缓冲区
 */
function createMarkedBuffer(imageBuffer, sourceBuffer, marker = '<<<FILE_DISGUISE_MARKER>>>') {
  if (!(imageBuffer instanceof ArrayBuffer) || !(sourceBuffer instanceof ArrayBuffer)) {
    throw new Error('imageBuffer和sourceBuffer必须是ArrayBuffer类型');
  }
  
  // 将标记字符串转换为ArrayBuffer
  const encoder = new TextEncoder();
  const markerBytes = encoder.encode(marker);
  const markerBuffer = markerBytes.buffer.slice(
    markerBytes.byteOffset,
    markerBytes.byteOffset + markerBytes.byteLength
  );
  
  // 合并：图像 + 标记 + 源文件
  return concatBuffers([imageBuffer, markerBuffer, sourceBuffer]);
}

/**
 * 从带标记的缓冲区中提取源文件
 * @param {ArrayBuffer} markedBuffer - 带标记的缓冲区
 * @param {string} marker - 标记字符串
 * @returns {ArrayBuffer|null} 提取的源文件数据，未找到标记返回null
 */
function extractFromMarkedBuffer(markedBuffer, marker = '<<<FILE_DISGUISE_MARKER>>>') {
  if (!(markedBuffer instanceof ArrayBuffer)) {
    throw new Error('markedBuffer必须是ArrayBuffer类型');
  }
  
  // 将标记字符串转换为字节数组
  const encoder = new TextEncoder();
  const markerBytes = encoder.encode(marker);
  
  // 查找标记位置
  const markerPosition = findByteSequence(markedBuffer, markerBytes);
  
  if (markerPosition === -1) {
    return null;
  }
  
  // 提取标记之后的所有数据
  const sourceStart = markerPosition + markerBytes.length;
  return extractSubBuffer(markedBuffer, sourceStart);
}

/**
 * 将ArrayBuffer转换为十六进制字符串（用于调试）
 * @param {ArrayBuffer} buffer - 要转换的ArrayBuffer
 * @param {number} maxBytes - 最多显示的字节数，默认16
 * @returns {string} 十六进制字符串
 */
function bufferToHex(buffer, maxBytes = 16) {
  if (!(buffer instanceof ArrayBuffer)) {
    return '';
  }
  
  const view = new Uint8Array(buffer);
  const bytes = Math.min(view.length, maxBytes);
  const hexArray = [];
  
  for (let i = 0; i < bytes; i++) {
    hexArray.push(view[i].toString(16).padStart(2, '0'));
  }
  
  const result = hexArray.join(' ');
  return bytes < view.length ? `${result}...` : result;
}

// 导出函数
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    concatBuffers,
    insertAt,
    extractSubBuffer,
    findByteSequence,
    createMarkedBuffer,
    extractFromMarkedBuffer,
    bufferToHex
  };
}
