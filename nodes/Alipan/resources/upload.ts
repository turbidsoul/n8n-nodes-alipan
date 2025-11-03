import type { INodeProperties } from 'n8n-workflow';

/**
 * 上传操作选项
 */
export const uploadOperations: INodeProperties[] = [
	{
		displayName: '操作',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['upload'],
			},
		},
		options: [
			{
				name: '单文件上传',
				value: 'singleFile',
				description: '上传单个文件',
				action: '单文件上传',
			},
			{
				name: '多文件上传',
				value: 'multipleFiles',
				description: '批量上传多个文件',
				action: '多文件上传',
			},
			{
				name: '分片上传',
				value: 'chunkedUpload',
				description: '大文件分片上传',
				action: '分片上传',
			},
			{
				name: '获取上传进度',
				value: 'getProgress',
				description: '获取上传进度',
				action: '获取上传进度',
			},
			{
				name: '取消上传',
				value: 'cancel',
				description: '取消正在进行的上传',
				action: '取消上传',
			},
			{
				name: '预检查',
				value: 'preCheck',
				description: '检查文件是否可以秒传',
				action: '预检查',
			},
		],
		default: 'singleFile',
	},
];

/**
 * 上传字段配置
 */
export const uploadFields: INodeProperties[] = [

	// 文件路径（单文件上传）
	{
		displayName: '文件路径',
		name: 'filePath',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile'],
			},
		},
		default: '',
		description: '要上传的文件路径',
	},

	// 文件数据（单文件上传）
	{
		displayName: '文件数据',
		name: 'fileData',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile'],
			},
		},
		default: '',
		description: '文件的二进制数据（Base64编码）',
	},

	// 文件列表（多文件上传）
	{
		displayName: '文件列表',
		name: 'fileList',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['multipleFiles'],
			},
		},
		default: {},
		options: [
			{
				name: 'files',
				displayName: '文件',
				values: [
					{
						displayName: '文件路径',
						name: 'filePath',
						type: 'string',
						default: '',
						description: '文件路径',
					},
					{
						displayName: '文件名',
						name: 'fileName',
						type: 'string',
						default: '',
						description: '上传后的文件名',
					},
					{
						displayName: '文件数据',
						name: 'fileData',
						type: 'string',
						default: '',
						description: '文件的二进制数据（Base64编码）',
					},
				],
			},
		],
		description: '要上传的文件列表',
	},

	// 上传目录ID
	{
		displayName: '上传目录ID',
		name: 'parentFileId',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'multipleFiles', 'chunkedUpload'],
			},
		},
		default: 'root',
		description: '文件上传到的目录ID，默认为根目录',
	},

	// 文件名
	{
		displayName: '文件名',
		name: 'fileName',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'chunkedUpload'],
			},
		},
		default: '',
		description: '上传后的文件名，留空则使用原文件名',
	},

	// 检查重名选项
	{
		displayName: '检查重名',
		name: 'checkNameMode',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'multipleFiles', 'chunkedUpload'],
			},
		},
		options: [
			{
				name: '自动重命名',
				value: 'auto_rename',
				description: '如果存在重名，自动添加后缀',
			},
			{
				name: '拒绝上传',
				value: 'refuse',
				description: '如果存在重名，拒绝上传',
			},
			{
				name: '覆盖文件',
				value: 'overwrite',
				description: '如果存在重名，覆盖原文件',
			},
		],
		default: 'auto_rename',
		description: '处理重名文件的方式',
	},

	// 分片大小（分片上传）
	{
		displayName: '分片大小（MB）',
		name: 'chunkSize',
		type: 'number',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['chunkedUpload'],
			},
		},
		default: 10,
		description: '每个分片的大小，单位MB',
		typeOptions: {
			minValue: 1,
			maxValue: 100,
		},
	},

	// 并发上传数
	{
		displayName: '并发上传数',
		name: 'concurrency',
		type: 'number',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['multipleFiles', 'chunkedUpload'],
			},
		},
		default: 3,
		description: '同时上传的文件或分片数量',
		typeOptions: {
			minValue: 1,
			maxValue: 10,
		},
	},

	// 上传进度回调
	{
		displayName: '启用进度监控',
		name: 'enableProgress',
		type: 'boolean',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'multipleFiles', 'chunkedUpload'],
			},
		},
		default: false,
		description: '是否启用上传进度监控',
	},

	// 重试次数
	{
		displayName: '重试次数',
		name: 'retryCount',
		type: 'number',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'multipleFiles', 'chunkedUpload'],
			},
		},
		default: 3,
		description: '上传失败时的重试次数',
		typeOptions: {
			minValue: 0,
			maxValue: 10,
		},
	},

	// 文件内容类型
	{
		displayName: '内容类型',
		name: 'contentType',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'chunkedUpload'],
			},
		},
		default: '',
		description: '文件的MIME类型，留空则自动检测',
	},

	// 文件大小（分片上传必需）
	{
		displayName: '文件大小（字节）',
		name: 'fileSize',
		type: 'number',
		required: true,
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['chunkedUpload'],
			},
		},
		default: 0,
		description: '要上传文件的总大小（字节）',
	},

	// 文件哈希值
	{
		displayName: '文件哈希',
		name: 'contentHash',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'chunkedUpload'],
			},
		},
		default: '',
		description: '文件的SHA1哈希值，用于秒传检测',
	},

	// 预检查选项
	{
		displayName: '启用预检查',
		name: 'preCheck',
		type: 'boolean',
		displayOptions: {
			show: {
				resource: ['upload'],
				operation: ['singleFile', 'chunkedUpload'],
			},
		},
		default: true,
		description: '上传前检查文件是否已存在（秒传功能）',
	},
];