const { src, dest } = require('gulp');

/**
 * 构建图标任务
 * 将icons目录下的SVG图标复制到dist目录
 */
function buildIcons() {
	return src('icons/**/*.svg')
		.pipe(dest('dist/icons'));
}

// 导出任务
exports['build:icons'] = buildIcons;
exports.default = buildIcons;