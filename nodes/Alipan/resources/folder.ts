import type { INodeProperties } from 'n8n-workflow';

/**
 * 文件夹操作选项
 */
export const folderOperations: INodeProperties[] = [
	{
		displayName: '操作',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['folder'],
			},
		},
		options: [
			{
				name: '创建文件夹',
				value: 'create',
				description: '在指定位置创建新文件夹',
				action: '创建文件夹',
			},
			{
				name: '获取文件夹列表',
				value: 'list',
				description: '获取指定目录下的文件夹列表',
				action: '获取文件夹列表',
			},
			{
				name: '获取文件夹详情',
				value: 'get',
				description: '获取指定文件夹的详细信息',
				action: '获取文件夹详情',
			},
			{
				name: '更新文件夹',
				value: 'update',
				description: '更新文件夹名称或其他属性',
				action: '更新文件夹',
			},
			{
				name: '删除文件夹',
				value: 'delete',
				description: '删除指定文件夹',
				action: '删除文件夹',
			},
			{
				name: '移动文件夹',
				value: 'move',
				description: '移动文件夹到指定位置',
				action: '移动文件夹',
			},
		],
		default: 'list',
	},
];

/**
 * 文件夹操作字段
 */
export const folderFields: INodeProperties[] = [
	// 文件夹名称（用于创建）
	{
		displayName: '文件夹名称',
		name: 'folderName',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['create'],
			},
		},
		default: '',
		description: '要创建的文件夹名称',
	},

	// 文件夹ID参数
	{
		displayName: '文件夹ID',
		name: 'folderId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['get', 'update', 'delete', 'move'],
			},
		},
		default: '',
		description: '要操作的文件夹ID',
	},

	// 父目录ID参数
	{
		displayName: '父目录ID',
		name: 'parentFileId',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['create', 'list', 'move'],
			},
		},
		default: 'root',
		description: '父目录ID，默认为根目录',
	},

	// 新文件夹名称（用于更新和移动）
	{
		displayName: '新文件夹名称',
		name: 'newName',
		type: 'string',
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['update', 'move'],
			},
		},
		default: '',
		description: '新的文件夹名称，留空则保持原名',
	},

	// 目标父目录ID（用于移动）
	{
		displayName: '目标父目录ID',
		name: 'toParentFileId',
		type: 'string',
		required: true,
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['move'],
			},
		},
		default: '',
		description: '移动到的目标父目录ID',
	},

	// 分页参数
	{
		displayName: '分页设置',
		name: 'pagination',
		type: 'collection',
		placeholder: '添加分页参数',
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['list'],
			},
		},
		default: {},
		options: [
			{
				displayName: '页面大小',
				name: 'limit',
				type: 'number',
				default: 50,
				description: '每页返回的文件夹数量，最大200',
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
				resource: ['folder'],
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
		description: '文件夹列表的排序方式',
	},

	// 递归删除选项
	{
		displayName: '递归删除',
		name: 'recursive',
		type: 'boolean',
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['delete'],
			},
		},
		default: false,
		description: '是否递归删除文件夹内的所有内容',
	},

	// 检查重名选项
	{
		displayName: '检查重名',
		name: 'checkNameMode',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['folder'],
				operation: ['create', 'move'],
			},
		},
		options: [
			{
				name: '自动重命名',
				value: 'auto_rename',
				description: '如果存在重名，自动添加后缀',
			},
			{
				name: '拒绝创建',
				value: 'refuse',
				description: '如果存在重名，拒绝创建',
			},
			{
				name: '忽略检查',
				value: 'ignore',
				description: '忽略重名检查',
			},
		],
		default: 'auto_rename',
		description: '处理重名文件夹的方式',
	},
];