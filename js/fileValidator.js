/**
 * 文件验证器模块
 * 负责文件类型验证、格式检测和完整性检查
 */

class FileValidator {
    constructor() {
        // 文件魔数（Magic Numbers）映射
        this.magicNumbers = {
            // 图像格式
            'image/png': [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
            'image/jpeg': [0xFF, 0xD8, 0xFF],
            'image/gif': [0x47, 0x49, 0x46, 0x38],
            'image/bmp': [0x42, 0x4D],
            'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF
            
            // 压缩格式
            'application/zip': [0x50, 0x4B, 0x03, 0x04],
            'application/x-rar': [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07],
            'application/x-7z-compressed': [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C],
            'application/x-tar': [0x75, 0x73, 0x74, 0x61, 0x72], // ustar (at offset 257)
            'application/gzip': [0x1F, 0x8B],
            'application/x-bzip2': [0x42, 0x5A, 0x68],
            'application/x-xz': [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00],
            
            // 视频格式
            'video/mp4': [0x00, 0x00, 0x00, null, 0x66, 0x74, 0x79, 0x70], // ....ftyp
            'video/x-msvideo': [0x52, 0x49, 0x46, 0x46], // RIFF (AVI)
            'video/x-matroska': [0x1A, 0x45, 0xDF, 0xA3], // MKV
            'video/quicktime': [0x00, 0x00, 0x00, null, 0x66, 0x74, 0x79, 0x70], // MOV
            'video/x-flv': [0x46, 0x4C, 0x56, 0x01], // FLV
            'video/x-ms-wmv': [0x30, 0x26, 0xB2, 0x75, 0x8E, 0x66, 0xCF, 0x11]
        };

        // 支持的文件类型
        this.supportedTypes = {
            source: {
                // 压缩文件
                'application/zip': ['.zip'],
                'application/x-rar': ['.rar'],
                'application/x-rar-compressed': ['.rar'],
                'application/x-7z-compressed': ['.7z'],
                'application/x-tar': ['.tar'],
                'application/gzip': ['.gz', '.gzip'],
                'application/x-bzip2': ['.bz2'],
                'application/x-xz': ['.xz'],
                
                // 视频文件
                'video/mp4': ['.mp4'],
                'video/x-msvideo': ['.avi'],
                'video/x-matroska': ['.mkv'],
                'video/quicktime': ['.mov'],
                'video/x-flv': ['.flv'],
                'video/x-ms-wmv': ['.wmv'],
                'video/webm': ['.webm']
            },
            cover: {
                // 伪装图像
                'image/png': ['.png'],
                'image/jpeg': ['.jpg', '.jpeg'],
                'image/gif': ['.gif'],
                'image/bmp': ['.bmp'],
                'image/webp': ['.webp']
            }
        };
    }

    /**
     * 验证文件类型
     * @param {File} file - 要验证的文件
     * @param {string} category - 文件类别 ('source' 或 'cover')
     * @returns {object} 验证结果 {valid, type, message}
     */
    validateFileType(file, category = 'source') {
        if (!file || !(file instanceof File)) {
            return {
                valid: false,
                type: null,
                message: '无效的文件对象'
            };
        }

        const supportedTypes = this.supportedTypes[category];
        if (!supportedTypes) {
            return {
                valid: false,
                type: null,
                message: '无效的文件类别'
            };
        }

        // 检查MIME类型
        const mimeType = file.type;
        const extension = this._getFileExtension(file.name);

        // 检查是否在支持列表中
        let isSupported = false;
        let detectedType = null;

        for (const [type, extensions] of Object.entries(supportedTypes)) {
            if (type === mimeType || extensions.includes(extension)) {
                isSupported = true;
                detectedType = type;
                break;
            }
        }

        if (!isSupported) {
            return {
                valid: false,
                type: detectedType,
                message: `不支持的文件类型: ${mimeType || extension}`
            };
        }

        return {
            valid: true,
            type: detectedType || mimeType,
            message: '文件类型有效'
        };
    }

    /**
     * 通过魔数检测文件格式
     * @param {ArrayBuffer} buffer - 文件数据缓冲区
     * @returns {Promise<object>} 检测结果 {format, confidence, message}
     */
    async detectFileFormat(buffer) {
        if (!buffer || !(buffer instanceof ArrayBuffer)) {
            return {
                format: null,
                confidence: 0,
                message: '无效的缓冲区'
            };
        }

        const bytes = new Uint8Array(buffer);
        
        // 检查每种格式的魔数
        for (const [format, magic] of Object.entries(this.magicNumbers)) {
            if (this._matchesMagicNumber(bytes, magic)) {
                return {
                    format: format,
                    confidence: 1.0,
                    message: `检测到格式: ${format}`
                };
            }
        }

        // 特殊处理：TAR格式（魔数在偏移257处）
        if (bytes.length > 262) {
            const tarMagic = [0x75, 0x73, 0x74, 0x61, 0x72]; // "ustar"
            const tarBytes = bytes.slice(257, 262);
            if (this._matchesMagicNumber(tarBytes, tarMagic, 0)) {
                return {
                    format: 'application/x-tar',
                    confidence: 1.0,
                    message: '检测到格式: application/x-tar'
                };
            }
        }

        return {
            format: null,
            confidence: 0,
            message: '无法识别文件格式'
        };
    }

    /**
     * 检查文件完整性
     * @param {ArrayBuffer} buffer - 文件数据缓冲区
     * @param {string} expectedFormat - 预期格式
     * @returns {Promise<object>} 完整性检查结果 {valid, issues, message}
     */
    async checkFileIntegrity(buffer, expectedFormat = null) {
        const issues = [];
        
        if (!buffer || !(buffer instanceof ArrayBuffer)) {
            return {
                valid: false,
                issues: ['无效的缓冲区'],
                message: '文件数据无效'
            };
        }

        const bytes = new Uint8Array(buffer);
        
        // 检查文件大小
        if (bytes.length === 0) {
            issues.push('文件为空');
        }

        // 检测实际格式
        const detection = await this.detectFileFormat(buffer);
        
        if (!detection.format) {
            issues.push('无法识别文件格式');
        }

        // 如果指定了预期格式，检查是否匹配
        if (expectedFormat && detection.format !== expectedFormat) {
            issues.push(`格式不匹配: 预期 ${expectedFormat}, 实际 ${detection.format || '未知'}`);
        }

        // 格式特定的完整性检查
        if (detection.format) {
            const formatIssues = await this._checkFormatSpecificIntegrity(bytes, detection.format);
            issues.push(...formatIssues);
        }

        return {
            valid: issues.length === 0,
            issues: issues,
            message: issues.length === 0 ? '文件完整性良好' : `发现 ${issues.length} 个问题`
        };
    }

    /**
     * 验证伪装文件
     * @param {ArrayBuffer} disguisedBuffer - 伪装文件缓冲区
     * @param {ArrayBuffer} originalSourceBuffer - 原始源文件缓冲区
     * @returns {Promise<object>} 验证结果
     */
    async validateDisguisedFile(disguisedBuffer, originalSourceBuffer) {
        const issues = [];

        // 检查伪装文件是否为有效图像
        const imageDetection = await this.detectFileFormat(disguisedBuffer);
        if (!imageDetection.format || !imageDetection.format.startsWith('image/')) {
            issues.push('伪装文件不是有效的图像格式');
        }

        // 检查大小合理性
        const disguisedSize = disguisedBuffer.byteLength;
        const originalSize = originalSourceBuffer.byteLength;
        
        if (disguisedSize < originalSize) {
            issues.push('伪装文件小于原始文件，可能数据丢失');
        }

        // 检查是否包含原始数据
        const containsOriginal = this._bufferContains(
            new Uint8Array(disguisedBuffer),
            new Uint8Array(originalSourceBuffer).slice(0, Math.min(1024, originalSize))
        );

        if (!containsOriginal) {
            issues.push('伪装文件中未找到原始文件数据');
        }

        return {
            valid: issues.length === 0,
            issues: issues,
            message: issues.length === 0 ? '伪装文件验证通过' : `验证失败: ${issues.join(', ')}`
        };
    }

    /**
     * 获取文件扩展名
     * @param {string} filename - 文件名
     * @returns {string} 扩展名（含点）
     * @private
     */
    _getFileExtension(filename) {
        const lastDot = filename.lastIndexOf('.');
        if (lastDot === -1) {
            return '';
        }
        return filename.substring(lastDot).toLowerCase();
    }

    /**
     * 匹配魔数
     * @param {Uint8Array} bytes - 字节数组
     * @param {Array} magic - 魔数数组
     * @param {number} offset - 起始偏移
     * @returns {boolean} 是否匹配
     * @private
     */
    _matchesMagicNumber(bytes, magic, offset = 0) {
        if (bytes.length < offset + magic.length) {
            return false;
        }

        for (let i = 0; i < magic.length; i++) {
            // null 表示通配符，跳过检查
            if (magic[i] === null) {
                continue;
            }
            
            if (bytes[offset + i] !== magic[i]) {
                return false;
            }
        }

        return true;
    }

    /**
     * 格式特定的完整性检查
     * @param {Uint8Array} bytes - 字节数组
     * @param {string} format - 文件格式
     * @returns {Promise<Array>} 问题列表
     * @private
     */
    async _checkFormatSpecificIntegrity(bytes, format) {
        const issues = [];

        switch (format) {
            case 'image/png':
                // 检查PNG结束标记
                if (!this._hasPNGEndMarker(bytes)) {
                    issues.push('PNG文件缺少IEND结束标记');
                }
                break;

            case 'image/jpeg':
                // 检查JPEG结束标记
                if (!this._hasJPEGEndMarker(bytes)) {
                    issues.push('JPEG文件缺少EOI结束标记');
                }
                break;

            case 'application/zip':
                // 检查ZIP中央目录
                if (!this._hasZIPCentralDirectory(bytes)) {
                    issues.push('ZIP文件缺少中央目录');
                }
                break;
        }

        return issues;
    }

    /**
     * 检查PNG结束标记
     * @param {Uint8Array} bytes - 字节数组
     * @returns {boolean} 是否存在
     * @private
     */
    _hasPNGEndMarker(bytes) {
        // PNG IEND chunk: 00 00 00 00 49 45 4E 44 AE 42 60 82
        const iend = [0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82];
        return this._bufferContains(bytes, new Uint8Array(iend));
    }

    /**
     * 检查JPEG结束标记
     * @param {Uint8Array} bytes - 字节数组
     * @returns {boolean} 是否存在
     * @private
     */
    _hasJPEGEndMarker(bytes) {
        // JPEG EOI: FF D9
        if (bytes.length < 2) return false;
        return bytes[bytes.length - 2] === 0xFF && bytes[bytes.length - 1] === 0xD9;
    }

    /**
     * 检查ZIP中央目录
     * @param {Uint8Array} bytes - 字节数组
     * @returns {boolean} 是否存在
     * @private
     */
    _hasZIPCentralDirectory(bytes) {
        // ZIP中央目录签名: 50 4B 01 02
        const signature = [0x50, 0x4B, 0x01, 0x02];
        return this._bufferContains(bytes, new Uint8Array(signature));
    }

    /**
     * 检查缓冲区是否包含子序列
     * @param {Uint8Array} buffer - 主缓冲区
     * @param {Uint8Array} sequence - 子序列
     * @returns {boolean} 是否包含
     * @private
     */
    _bufferContains(buffer, sequence) {
        if (sequence.length === 0 || buffer.length < sequence.length) {
            return false;
        }

        for (let i = 0; i <= buffer.length - sequence.length; i++) {
            let found = true;
            for (let j = 0; j < sequence.length; j++) {
                if (buffer[i + j] !== sequence[j]) {
                    found = false;
                    break;
                }
            }
            if (found) {
                return true;
            }
        }

        return false;
    }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileValidator;
}
