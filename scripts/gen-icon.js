// 生成 Acolyte ICO 图标
// 使用 PNG 转 ICO 的简单方法
const fs = require('fs');
const path = require('path');

// 创建一个 256x256 的简单 PNG 图标
// 紫色渐变背景 + "A" 字母
const { createCanvas } = require('canvas');
