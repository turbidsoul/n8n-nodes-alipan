import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { AlipanApiService } from './AlipanApiService';

/**
 * 阿里云盘文件夹服务类
 * 实现文件夹的创建、查询、更新、删除、移动等功能
 */
export class AlipanFolderService extends AlipanApiService {
	constructor(executeFunctions: IExecuteFunctions) {
		super(executeFunctions);
	}

	/**
	 * 创建文件夹
	 * @param itemIndex - 项目索引
	 * @returns 创建结果
	 */
	async createFolder(itemIndex: number): Promise<IDataObject> {
		const name = this.executeFunctions.getNodeParameter('name', itemIndex) as string;
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;

		if (!name.trim()) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'文件夹名称不能为空',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: parentFileId,
			name: name.trim(),
			type: 'folder',
			check_name_mode: checkNameMode,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/create', requestBody);

		return {
			success: true,
			message: '文件夹创建成功',
			...response,
		};
	}

	/**
	 * 获取文件夹列表
	 * @param itemIndex - 项目索引
	 * @returns 文件夹列表
	 */
	async listFolders(itemIndex: number): Promise<IDataObject> {
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const pagination = this.executeFunctions.getNodeParameter('pagination', itemIndex, {}) as IDataObject;
		const orderBy = this.executeFunctions.getNodeParameter('orderBy', itemIndex, 'updated_at DESC') as string;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: parentFileId,
			order_by: orderBy,
			order_direction: orderBy.includes('DESC') ? 'DESC' : 'ASC',
			type: 'folder',
		};

		// 添加分页参数
		if (pagination.limit) {
			requestBody.limit = pagination.limit;
		}
		if (pagination.marker) {
			requestBody.marker = pagination.marker;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/list', requestBody);

		return {
			items: response.items || [],
			next_marker: response.next_marker,
			total_count: response.items?.length || 0,
		};
	}

	/**
	 * 获取文件夹详情
	 * @param itemIndex - 项目索引
	 * @returns 文件夹详情
	 */
	async getFolder(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/get', requestBody);

		return response;
	}

	/**
	 * 更新文件夹
	 * @param itemIndex - 项目索引
	 * @returns 更新结果
	 */
	async updateFolder(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex) as string;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		if (!newName.trim()) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'新文件夹名称不能为空',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
			name: newName.trim(),
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/update', requestBody);

		return {
			success: true,
			message: '文件夹更新成功',
			...response,
		};
	}

	/**
	 * 删除文件夹
	 * @param itemIndex - 项目索引
	 * @returns 删除结果
	 */
	async deleteFolder(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;
		const permanently = this.executeFunctions.getNodeParameter('permanently', itemIndex, false) as boolean;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
		};

		// 如果是永久删除，添加相应参数
		if (permanently) {
			requestBody.permanently = true;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', requestBody);

		return {
			success: true,
			folder_id: folderId,
			message: permanently ? '文件夹永久删除成功' : '文件夹删除成功',
			...response,
		};
	}

	/**
	 * 移动文件夹
	 * @param itemIndex - 项目索引
	 * @returns 移动结果
	 */
	async moveFolder(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;
		const toParentFileId = this.executeFunctions.getNodeParameter('toParentFileId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex, '') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		// 检查是否尝试移动到自身或子目录
		if (folderId === toParentFileId) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'不能将文件夹移动到自身',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
			to_parent_file_id: toParentFileId,
			check_name_mode: checkNameMode,
		};

		if (newName) {
			requestBody.new_name = newName.trim();
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/move', requestBody);

		return {
			success: true,
			folder_id: folderId,
			new_folder_id: response.file_id,
			message: '文件夹移动成功',
			...response,
		};
	}

	/**
	 * 复制文件夹
	 * @param itemIndex - 项目索引
	 * @returns 复制结果
	 */
	async copyFolder(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;
		const toParentFileId = this.executeFunctions.getNodeParameter('toParentFileId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex, '') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
			to_parent_file_id: toParentFileId,
			check_name_mode: checkNameMode,
		};

		if (newName) {
			requestBody.new_name = newName.trim();
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/copy', requestBody);

		return {
			success: true,
			original_folder_id: folderId,
			new_folder_id: response.file_id,
			message: '文件夹复制成功',
			...response,
		};
	}

	/**
	 * 获取文件夹路径
	 * @param itemIndex - 项目索引
	 * @returns 文件夹路径信息
	 */
	async getFolderPath(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: folderId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/getPath', requestBody);

		return {
			folder_id: folderId,
			path: response.items || [],
			full_path: this.buildFullPath(response.items || []),
			...response,
		};
	}

	/**
	 * 构建完整路径字符串
	 * @param pathItems - 路径项目数组
	 * @returns 完整路径字符串
	 */
	private buildFullPath(pathItems: IDataObject[]): string {
		if (!pathItems || pathItems.length === 0) {
			return '/';
		}

		return '/' + pathItems
			.filter(item => item.name && item.name !== 'root')
			.map(item => item.name)
			.join('/');
	}

	/**
	 * 递归获取文件夹内容
	 * @param itemIndex - 项目索引
	 * @returns 递归内容结果
	 */
	async getFolderContentsRecursive(itemIndex: number): Promise<IDataObject> {
		const folderId = this.executeFunctions.getNodeParameter('folderId', itemIndex) as string;
		const maxDepth = this.executeFunctions.getNodeParameter('maxDepth', itemIndex, 3) as number;

		if (!this.validateFileId(folderId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件夹ID格式',
				{ itemIndex }
			);
		}

		const result = await this.getFolderContentsRecursiveInternal(folderId, 0, maxDepth);

		return {
			folder_id: folderId,
			max_depth: maxDepth,
			total_files: this.countFiles((result.items as IDataObject[]) || []),
			total_folders: this.countFolders((result.items as IDataObject[]) || []),
			...result,
		};
	}

	/**
	 * 递归获取文件夹内容的内部实现
	 * @param folderId - 文件夹ID
	 * @param currentDepth - 当前深度
	 * @param maxDepth - 最大深度
	 * @returns 递归内容结果
	 */
	private async getFolderContentsRecursiveInternal(
		folderId: string,
		currentDepth: number,
		maxDepth: number
	): Promise<IDataObject> {
		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: folderId,
			limit: 200, // 每次获取最多200个项目
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/list', requestBody);
		const items = response.items || [];

		// 如果还没有达到最大深度，递归获取子文件夹内容
		if (currentDepth < maxDepth) {
			for (const item of items) {
				if (item.type === 'folder') {
					try {
						const subContents = await this.getFolderContentsRecursiveInternal(
							item.file_id,
							currentDepth + 1,
							maxDepth
						);
						item.children = subContents.items;
					} catch (error) {
						// 如果获取子文件夹失败，记录错误但继续处理其他文件夹
						item.error = error.message;
					}
				}
			}
		}

		return {
			items,
			depth: currentDepth,
			has_more: !!response.next_marker,
		};
	}

	/**
	 * 统计文件数量
	 * @param items - 项目数组
	 * @returns 文件数量
	 */
	private countFiles(items: IDataObject[]): number {
		let count = 0;
		for (const item of items) {
			if (item.type === 'file') {
				count++;
			} else if (item.children) {
				count += this.countFiles(item.children as IDataObject[]);
			}
		}
		return count;
	}

	/**
	 * 统计文件夹数量
	 * @param items - 项目数组
	 * @returns 文件夹数量
	 */
	private countFolders(items: IDataObject[]): number {
		let count = 0;
		for (const item of items) {
			if (item.type === 'folder') {
				count++;
				if (item.children) {
					count += this.countFolders(item.children as IDataObject[]);
				}
			}
		}
		return count;
	}
}