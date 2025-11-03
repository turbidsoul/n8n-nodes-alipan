import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchItems,
	INodeListSearchResult,
} from 'n8n-workflow';

/**
 * 获取驱动器列表
 * @param this - N8N加载选项函数上下文
 * @param filter - 过滤条件
 * @param paginationToken - 分页令牌
 * @returns 驱动器列表搜索结果
 */
export async function getDrives(
	this: ILoadOptionsFunctions,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	try {
		// 获取认证信息
		const credentials = await this.getCredentials('alipanApi');
		const accessToken = credentials.accessToken as string;

		// 构建请求
		const requestOptions = {
			method: 'POST' as const,
			url: 'https://openapi.alipan.com/adrive/v1.0/user/getDriveInfo',
			headers: {
				'Authorization': `Bearer ${accessToken}`,
				'Content-Type': 'application/json',
			},
			json: true,
		};

		const response = await this.helpers.httpRequest(requestOptions);

		const drives: INodeListSearchItems[] = [];

		// 添加默认驱动器
		if (response.default_drive_id) {
			drives.push({
				name: `默认驱动器 (${response.default_drive_id})`,
				value: response.default_drive_id,
			});
		}

		// 添加其他驱动器（如果有）
		if (response.resource_drive_id && response.resource_drive_id !== response.default_drive_id) {
			drives.push({
				name: `资源驱动器 (${response.resource_drive_id})`,
				value: response.resource_drive_id,
			});
		}

		if (response.backup_drive_id && response.backup_drive_id !== response.default_drive_id) {
			drives.push({
				name: `备份驱动器 (${response.backup_drive_id})`,
				value: response.backup_drive_id,
			});
		}

		// 应用过滤条件
		let filteredDrives = drives;
		if (filter) {
			const filterLower = filter.toLowerCase();
			filteredDrives = drives.filter(drive =>
				drive.name.toLowerCase().includes(filterLower) ||
				String(drive.value).toLowerCase().includes(filterLower)
			);
		}

		return {
			results: filteredDrives,
		};

	} catch (error) {
		// 如果获取失败，返回空结果
		return {
			results: [],
		};
	}
}

/**
 * 获取文件夹列表（用于选择父目录）
 * @param this - N8N加载选项函数上下文
 * @param filter - 过滤条件
 * @param paginationToken - 分页令牌
 * @returns 文件夹列表搜索结果
 */
export async function getFolders(
	this: ILoadOptionsFunctions,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	try {
		// 获取认证信息
		const credentials = await this.getCredentials('alipanApi');
		const accessToken = credentials.accessToken as string;

		// 获取驱动器信息
		const driveResponse = await this.helpers.httpRequest({
			method: 'POST',
			url: 'https://openapi.alipan.com/adrive/v1.0/user/getDriveInfo',
			headers: {
				'Authorization': `Bearer ${accessToken}`,
				'Content-Type': 'application/json',
			},
			json: true,
		});

		const driveId = driveResponse.default_drive_id;

		// 获取文件夹列表
		const requestBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: 'root',
			type: 'folder',
			limit: 100,
		};

		if (paginationToken) {
			requestBody.marker = paginationToken;
		}

		const response = await this.helpers.httpRequest({
			method: 'POST',
			url: 'https://openapi.alipan.com/adrive/v1.0/openFile/list',
			headers: {
				'Authorization': `Bearer ${accessToken}`,
				'Content-Type': 'application/json',
			},
			body: requestBody,
			json: true,
		});

		const folders: INodeListSearchItems[] = [
			{
				name: '根目录',
				value: 'root',
			},
		];

		// 添加文件夹
		if (response.items) {
			for (const item of response.items) {
				if (item.type === 'folder') {
					folders.push({
						name: item.name,
						value: item.file_id,
					});
				}
			}
		}

		// 应用过滤条件
		let filteredFolders = folders;
		if (filter) {
			const filterLower = filter.toLowerCase();
			filteredFolders = folders.filter(folder =>
				folder.name.toLowerCase().includes(filterLower)
			);
		}

		return {
			results: filteredFolders,
			paginationToken: response.next_marker,
		};

	} catch (error) {
		// 如果获取失败，返回根目录
		return {
			results: [
				{
					name: '根目录',
					value: 'root',
				},
			],
		};
	}
}

/**
 * 获取文件类型选项
 * @param this - N8N加载选项函数上下文
 * @param filter - 过滤条件
 * @returns 文件类型列表搜索结果
 */
export async function getFileTypes(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const fileTypes: INodeListSearchItems[] = [
		{
			name: '所有文件',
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
	];

	// 应用过滤条件
	let filteredTypes = fileTypes;
	if (filter) {
		const filterLower = filter.toLowerCase();
		filteredTypes = fileTypes.filter(type =>
			type.name.toLowerCase().includes(filterLower) ||
			String(type.value).toLowerCase().includes(filterLower)
		);
	}

	return {
		results: filteredTypes,
	};
}

/**
 * 获取排序选项
 * @param this - N8N加载选项函数上下文
 * @param filter - 过滤条件
 * @returns 排序选项列表搜索结果
 */
export async function getSortOptions(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const sortOptions: INodeListSearchItems[] = [
		{
			name: '修改时间（降序）',
			value: 'updated_at DESC',
		},
		{
			name: '修改时间（升序）',
			value: 'updated_at ASC',
		},
		{
			name: '创建时间（降序）',
			value: 'created_at DESC',
		},
		{
			name: '创建时间（升序）',
			value: 'created_at ASC',
		},
		{
			name: '文件名（A-Z）',
			value: 'name ASC',
		},
		{
			name: '文件名（Z-A）',
			value: 'name DESC',
		},
		{
			name: '文件大小（大到小）',
			value: 'size DESC',
		},
		{
			name: '文件大小（小到大）',
			value: 'size ASC',
		},
	];

	// 应用过滤条件
	let filteredOptions = sortOptions;
	if (filter) {
		const filterLower = filter.toLowerCase();
		filteredOptions = sortOptions.filter(option =>
			option.name.toLowerCase().includes(filterLower) ||
			String(option.value).toLowerCase().includes(filterLower)
		);
	}

	return {
		results: filteredOptions,
	};
}

/**
	 * 获取检查名称模式选项
	 * @param this - N8N加载选项函数上下文
	 * @param filter - 过滤条件
	 * @returns 检查名称模式选项列表搜索结果
	 */
export async function getCheckNameModes(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const checkNameModes: INodeListSearchItems[] = [
		{
			name: '自动重命名',
			value: 'auto_rename',
		},
		{
			name: '覆盖',
			value: 'overwrite',
		},
		{
			name: '拒绝',
			value: 'refuse',
		},
		{
			name: '忽略',
			value: 'ignore',
		},
	];

	// 应用过滤条件
	let filteredModes = checkNameModes;
	if (filter) {
		const filterLower = filter.toLowerCase();
		filteredModes = checkNameModes.filter(mode =>
			mode.name.toLowerCase().includes(filterLower) ||
			String(mode.value).toLowerCase().includes(filterLower)
		);
	}

	return {
		results: filteredModes,
	};
}