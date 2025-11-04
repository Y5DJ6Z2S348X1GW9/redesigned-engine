#!/usr/bin/env python3
"""
图像资源生成脚本
生成文件伪装网站所需的所有图标和图像
"""

from PIL import Image, ImageDraw, ImageFont
import os

# 确保输出目录存在
output_dir = os.path.join(os.path.dirname(__file__), 'images')
os.makedirs(output_dir, exist_ok=True)

def create_logo(size=256):
    """生成网站Logo - 带渐变和几何图形，体现"伪装"概念"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 创建渐变背景（从蓝色到紫色）
    for y in range(size):
        # 渐变色计算
        ratio = y / size
        r = int(74 + (147 - 74) * ratio)  # 74 -> 147
        g = int(144 + (51 - 144) * ratio)  # 144 -> 51
        b = int(226 + (234 - 226) * ratio)  # 226 -> 234
        draw.line([(0, y), (size, y)], fill=(r, g, b, 255))
    
    # 绘制几何图形 - 两个重叠的正方形，象征"伪装"
    margin = size // 6
    square_size = size - 2 * margin
    
    # 第一个正方形（图像层）- 白色半透明
    draw.rectangle(
        [margin, margin, margin + square_size, margin + square_size],
        outline=(255, 255, 255, 200),
        width=size//32
    )
    
    # 第二个正方形（文件层）- 稍微偏移，黄色半透明
    offset = size // 12
    draw.rectangle(
        [margin + offset, margin + offset, 
         margin + square_size + offset, margin + square_size + offset],
        outline=(255, 215, 0, 200),
        width=size//32
    )
    
    # 中心添加一个小圆圈
    center = size // 2
    circle_radius = size // 10
    draw.ellipse(
        [center - circle_radius, center - circle_radius,
         center + circle_radius, center + circle_radius],
        fill=(255, 255, 255, 230)
    )
    
    return img

def create_archive_icon(size=128):
    """生成压缩文件图标 - ZIP文件夹样式"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 文件夹主体 - 黄色
    folder_color = (255, 193, 7, 255)
    folder_dark = (245, 166, 35, 255)
    
    # 文件夹标签
    tab_width = size // 3
    tab_height = size // 8
    draw.rectangle(
        [size//6, size//4, size//6 + tab_width, size//4 + tab_height],
        fill=folder_dark
    )
    
    # 文件夹主体
    draw.rectangle(
        [size//8, size//4 + tab_height, size*7//8, size*7//8],
        fill=folder_color
    )
    
    # 添加拉链效果（表示压缩）
    zip_x = size // 2
    zip_start = size // 3
    zip_end = size * 3 // 4
    
    # 拉链线
    draw.line([(zip_x, zip_start), (zip_x, zip_end)], 
              fill=(100, 100, 100, 255), width=size//40)
    
    # 拉链齿
    teeth_count = 8
    for i in range(teeth_count):
        y = zip_start + (zip_end - zip_start) * i // teeth_count
        draw.rectangle(
            [zip_x - size//30, y, zip_x + size//30, y + size//50],
            fill=(150, 150, 150, 255)
        )
    
    return img

def create_video_icon(size=128):
    """生成视频文件图标 - 播放按钮样式"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 圆形背景 - 红色渐变
    center = size // 2
    radius = size * 2 // 5
    
    # 绘制圆形
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        fill=(231, 76, 60, 255)
    )
    
    # 绘制播放三角形 - 白色
    triangle_size = radius // 2
    triangle_offset = size // 20
    triangle_points = [
        (center - triangle_size//2 + triangle_offset, center - triangle_size),
        (center - triangle_size//2 + triangle_offset, center + triangle_size),
        (center + triangle_size + triangle_offset, center)
    ]
    draw.polygon(triangle_points, fill=(255, 255, 255, 255))
    
    # 添加胶片边框效果
    frame_margin = size // 10
    frame_size = size - 2 * frame_margin
    
    # 四个角的小方块
    corner_size = size // 15
    corners = [
        (frame_margin, frame_margin),
        (size - frame_margin - corner_size, frame_margin),
        (frame_margin, size - frame_margin - corner_size),
        (size - frame_margin - corner_size, size - frame_margin - corner_size)
    ]
    
    for x, y in corners:
        draw.rectangle(
            [x, y, x + corner_size, y + corner_size],
            fill=(100, 100, 100, 200)
        )
    
    return img

def create_image_icon(size=128):
    """生成图像文件图标 - 图片框架样式"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 图片框架 - 深灰色
    frame_color = (52, 73, 94, 255)
    frame_margin = size // 8
    frame_width = size // 20
    
    # 外框
    draw.rectangle(
        [frame_margin, frame_margin, size - frame_margin, size - frame_margin],
        outline=frame_color,
        width=frame_width
    )
    
    # 内部渐变背景（天空到草地）
    inner_margin = frame_margin + frame_width
    inner_size = size - 2 * inner_margin
    
    for y in range(inner_size):
        ratio = y / inner_size
        if ratio < 0.6:  # 天空部分
            r = int(135 + (100 - 135) * (ratio / 0.6))
            g = int(206 + (180 - 206) * (ratio / 0.6))
            b = int(250 + (220 - 250) * (ratio / 0.6))
        else:  # 草地部分
            local_ratio = (ratio - 0.6) / 0.4
            r = int(100 + (34 - 100) * local_ratio)
            g = int(180 + (139 - 180) * local_ratio)
            b = int(220 + (34 - 220) * local_ratio)
        
        draw.line(
            [(inner_margin, inner_margin + y), 
             (size - inner_margin, inner_margin + y)],
            fill=(r, g, b, 255)
        )
    
    # 绘制太阳
    sun_x = size * 3 // 4
    sun_y = size // 3
    sun_radius = size // 12
    draw.ellipse(
        [sun_x - sun_radius, sun_y - sun_radius,
         sun_x + sun_radius, sun_y + sun_radius],
        fill=(255, 220, 100, 255)
    )
    
    # 绘制山峰
    mountain_points = [
        (inner_margin, size - inner_margin),
        (size // 3, size // 2),
        (size // 2, size * 2 // 3),
        (size * 2 // 3, size // 2 + size // 10),
        (size - inner_margin, size - inner_margin)
    ]
    draw.polygon(mountain_points, fill=(100, 100, 120, 255))
    
    return img

def create_download_icon(size=64):
    """生成下载按钮图标 - 下载箭头样式"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 圆形背景 - 绿色
    center = size // 2
    radius = size * 2 // 5
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        fill=(80, 200, 120, 255)
    )
    
    # 下载箭头
    arrow_width = size // 8
    arrow_top = size // 4
    arrow_bottom = size * 5 // 8
    
    # 箭头竖线
    draw.rectangle(
        [center - arrow_width//2, arrow_top,
         center + arrow_width//2, arrow_bottom],
        fill=(255, 255, 255, 255)
    )
    
    # 箭头三角形
    arrow_head_size = size // 5
    arrow_points = [
        (center - arrow_head_size, arrow_bottom - arrow_head_size//2),
        (center + arrow_head_size, arrow_bottom - arrow_head_size//2),
        (center, arrow_bottom + arrow_head_size//2)
    ]
    draw.polygon(arrow_points, fill=(255, 255, 255, 255))
    
    # 底部横线（表示下载到本地）
    line_y = size * 3 // 4
    line_width = size // 3
    draw.line(
        [(center - line_width, line_y), (center + line_width, line_y)],
        fill=(255, 255, 255, 255),
        width=size//16
    )
    
    return img

def main():
    """生成所有图像资源"""
    print("开始生成图像资源...")
    
    # 生成Logo
    print("生成 logo.png (256x256)...")
    logo = create_logo(256)
    logo.save(os.path.join(output_dir, 'logo.png'), 'PNG', optimize=True)
    
    # 生成压缩文件图标
    print("生成 icon-archive.png (128x128)...")
    archive = create_archive_icon(128)
    archive.save(os.path.join(output_dir, 'icon-archive.png'), 'PNG', optimize=True)
    
    # 生成视频文件图标
    print("生成 icon-video.png (128x128)...")
    video = create_video_icon(128)
    video.save(os.path.join(output_dir, 'icon-video.png'), 'PNG', optimize=True)
    
    # 生成图像文件图标
    print("生成 icon-image.png (128x128)...")
    image = create_image_icon(128)
    image.save(os.path.join(output_dir, 'icon-image.png'), 'PNG', optimize=True)
    
    # 生成下载图标
    print("生成 icon-download.png (64x64)...")
    download = create_download_icon(64)
    download.save(os.path.join(output_dir, 'icon-download.png'), 'PNG', optimize=True)
    
    print(f"\n所有图像已成功生成到 {output_dir} 目录！")
    print("\n生成的文件:")
    print("  - logo.png (256x256)")
    print("  - icon-archive.png (128x128)")
    print("  - icon-video.png (128x128)")
    print("  - icon-image.png (128x128)")
    print("  - icon-download.png (64x64)")

if __name__ == '__main__':
    main()
