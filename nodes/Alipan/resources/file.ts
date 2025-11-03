import type { INodeProperties } from 'n8n-workflow';

/**
 * 文件操作选项
 */
export const fileOperations: INodeProperties[] = [
	{
		displayName: '操作',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['file'],
			},
		},
		options: [
			{
				name: '获取文件列表',
				value: 'list',
				description: '获取指定目录下的文件列表',
				action: '获取文件列表',
			},
			{
				name: '获取文件详情',
				value: 'get',
				description: '获取指定文件的详细信息',
				action: '获取文件详情',
			},
			{
				name: '更新文件',
				value: 'update',
				description: '更新文件内容或元数据',
				action: '更新文件',
			},
			{
				name: '删除文件',
				value: 'delete',
				description: '删除指定文件',
				action: '删除文件',
			},
			{
				name: '移动文件',
				value: 'move',
				description: '移动文件到指定位置',
				action: '移动文件',
			},
			{
				name: '复制文件',
				value: 'copy',
				description: '复制文件到指定位置',
				action: '复制文件',
			},
			{
				name: '搜索文件',
				value: 'search',
				description: '根据条件搜索文件',
				action: '搜索文件',
			},
			{
				name: '获取下载链接',
				value: 'getDownloadUrl',
				description: '获取文件的下载链接',
				action: '获取下载链接',
			},
		],
		default: 'list',
	},
];

/**
 * 文件操作字段
 */
export const fileFields: INodeProperties[] = [
	// 文件ID参数
	{
		displayName: '文件ID',
		name: 'fileId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['get', 'update', 'delete', 'move', 'copy', 'getDownloadUrl'],
			},
		},
		default: '',
		description: '要操作的文件ID',
	},

	// 父目录ID参数
	{
		displayName: '父目录ID',
		name: 'parentFileId',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['list', 'move', 'copy'],
			},
		},
		default: 'root',
		description: '父目录ID，默认为根目录',
	},

	// 分页参数
	{
		displayName: '分页设置',
		name: 'pagination',
		type: 'collection',
		placeholder: '添加分页参数',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['list', 'search'],
			},
		},
		default: {},
		options: [
			{
				displayName: '页面大小',
				name: 'limit',
				type: 'number',
				default: 50,
				description: '每页返回的文件数量，最大200',
				typeOptions: {
					minValue: 1,
					maxValue: 200,
				},
			},
			{
				displayName: '标记',
				name: 'marker',
				type: 'string',
				default: '',
				description: '分页标记，用于获取下一页数据',
			},
		],
	},

	// 排序参数
	{
		displayName: '排序方式',
		name: 'orderBy',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['list'],
			},
		},
		options: [
			{
				name: '按名称升序',
				value: 'name ASC',
			},
			{
				name: '按名称降序',
				value: 'name DESC',
			},
			{
				name: '按大小升序',
				value: 'size ASC',
			},
			{
				name: '按大小降序',
				value: 'size DESC',
			},
			{
				name: '按修改时间升序',
				value: 'updated_at ASC',
			},
			{
				name: '按修改时间降序',
				value: 'updated_at DESC',
			},
			{
				name: '按创建时间升序',
				value: 'created_at ASC',
			},
			{
				name: '按创建时间降序',
				value: 'created_at DESC',
			},
		],
		default: 'updated_at DESC',
		description: '文件列表的排序方式',
	},

	// 文件类型过滤
	{
		displayName: '文件类型过滤',
		name: 'category',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['list', 'search'],
			},
		},
		options: [
			{
				name: '全部',
				value: 'all',
			},
			{
				name: '图片',
				value: 'image',
			},
			{
				name: '视频',
				value: 'video',
			},
			{
				name: '音频',
				value: 'audio',
			},
			{
				name: '文档',
				value: 'doc',
			},
			{
				name: '压缩包',
				value: 'zip',
			},
			{
				name: '其他',
				value: 'others',
			},
		],
		default: 'all',
		description: '按文件类型过滤',
	},

	// 搜索关键词
	{
		displayName: '搜索关键词',
		name: 'query',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['search'],
			},
		},
		default: '',
		description: '搜索文件名的关键词',
	},

	// 目标父目录ID（用于移动和复制）
	{
		displayName: '目标父目录ID',
		name: 'toParentFileId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['move', 'copy'],
			},
		},
		default: '',
		description: '移动或复制到的目标父目录ID',
	},

	// 新文件名（用于移动和复制）
	{
		displayName: '新文件名',
		name: 'newName',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['move', 'copy', 'update'],
			},
		},
		default: '',
		description: '新的文件名，留空则保持原名',
	},

	// 文件内容更新
	{
		displayName: '文件内容',
		name: 'content',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['update'],
			},
		},
		default: '',
		description: '新的文件内容（仅支持文本文件）',
	},

	// 覆盖选项
	{
		displayName: '覆盖已存在文件',
		name: 'overwrite',
		type: 'boolean',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['move', 'copy'],
			},
		},
		default: false,
		description: '如果目标位置已存在同名文件，是否覆盖',
	},

	// 下载链接有效期
	{
		displayName: '下载链接有效期（秒）',
		name: 'expireSec',
		type: 'number',
		displayOptions: {
			show: {
				resource: ['file'],
				operation: ['getDownloadUrl'],
			},
		},
		default: 3600,
		description: '下载链接的有效期，默认1小时',
		typeOptions: {
			minValue: 60,
			maxValue: 86400,
		},
	},
];