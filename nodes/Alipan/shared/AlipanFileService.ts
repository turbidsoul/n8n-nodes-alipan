import type { IExecuteFunctions, IDataObject } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { AlipanApiService } from './AlipanApiService';

/**
 * 阿里云盘文件服务类
 * 实现文件的增删改查、移动、复制、搜索等功能
 */
export class AlipanFileService extends AlipanApiService {
	constructor(executeFunctions: IExecuteFunctions) {
		super(executeFunctions);
	}

	/**
	 * 获取文件列表
	 * @param itemIndex - 项目索引
	 * @returns 文件列表
	 */
	async listFiles(itemIndex: number): Promise<IDataObject> {
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const pagination = this.executeFunctions.getNodeParameter('pagination', itemIndex, {}) as IDataObject;
		const orderBy = this.executeFunctions.getNodeParameter('orderBy', itemIndex, 'updated_at DESC') as string;
		const category = this.executeFunctions.getNodeParameter('category', itemIndex, 'all') as string;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: parentFileId,
			order_by: orderBy,
			order_direction: orderBy.includes('DESC') ? 'DESC' : 'ASC',
			type: 'file',
		};

		// 添加分页参数
		if (pagination.limit) {
			requestBody.limit = pagination.limit;
		}
		if (pagination.marker) {
			requestBody.marker = pagination.marker;
		}

		// 添加文件类型过滤
		if (category && category !== 'all') {
			requestBody.category = category;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/list', requestBody);

		return {
			items: response.items || [],
			next_marker: response.next_marker,
			total_count: response.items?.length || 0,
		};
	}

	/**
	 * 获取文件详情
	 * @param itemIndex - 项目索引
	 * @returns 文件详情
	 */
	async getFile(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/get', requestBody);

		// 添加格式化的文件大小
		if (response.size) {
			response.formatted_size = this.formatFileSize(response.size);
		}

		return response;
	}

	/**
	 * 更新文件
	 * @param itemIndex - 项目索引
	 * @returns 更新结果
	 */
	async updateFile(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex, '') as string;
		const content = this.executeFunctions.getNodeParameter('content', itemIndex, '') as string;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
		};

		// 更新文件名
		if (newName) {
			requestBody.name = newName;
		}

		// 更新文件内容（仅支持小文件）
		if (content) {
			// 先获取文件信息
			const fileInfo = await this.getFile(itemIndex);
			
			if ((fileInfo.size as number) && (fileInfo.size as number) > 1024 * 1024) { // 1MB限制
				throw new NodeOperationError(
					this.executeFunctions.getNode(),
					'文件内容更新仅支持小于1MB的文件',
					{ itemIndex }
				);
			}

			// 这里需要实现文件内容更新的逻辑
			// 由于阿里云盘API的限制，可能需要重新上传文件
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'文件内容更新功能需要重新上传，请使用上传功能',
				{ itemIndex }
			);
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/update', requestBody);

		return response;
	}

	/**
	 * 删除文件
	 * @param itemIndex - 项目索引
	 * @returns 删除结果
	 */
	async deleteFile(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', requestBody);

		return {
			success: true,
			file_id: fileId,
			message: '文件删除成功',
			...response,
		};
	}

	/**
	 * 移动文件
	 * @param itemIndex - 项目索引
	 * @returns 移动结果
	 */
	async moveFile(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;
		const toParentFileId = this.executeFunctions.getNodeParameter('toParentFileId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex, '') as string;
		const overwrite = this.executeFunctions.getNodeParameter('overwrite', itemIndex, false) as boolean;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
			to_parent_file_id: toParentFileId,
			check_name_mode: overwrite ? 'overwrite' : 'auto_rename',
		};

		if (newName) {
			requestBody.new_name = newName;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/move', requestBody);

		return {
			success: true,
			file_id: fileId,
			new_file_id: response.file_id,
			message: '文件移动成功',
			...response,
		};
	}

	/**
	 * 复制文件
	 * @param itemIndex - 项目索引
	 * @returns 复制结果
	 */
	async copyFile(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;
		const toParentFileId = this.executeFunctions.getNodeParameter('toParentFileId', itemIndex) as string;
		const newName = this.executeFunctions.getNodeParameter('newName', itemIndex, '') as string;
		const overwrite = this.executeFunctions.getNodeParameter('overwrite', itemIndex, false) as boolean;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
			to_parent_file_id: toParentFileId,
			check_name_mode: overwrite ? 'overwrite' : 'auto_rename',
		};

		if (newName) {
			requestBody.new_name = newName;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/copy', requestBody);

		return {
			success: true,
			original_file_id: fileId,
			new_file_id: response.file_id,
			message: '文件复制成功',
			...response,
		};
	}

	/**
	 * 搜索文件
	 * @param itemIndex - 项目索引
	 * @returns 搜索结果
	 */
	async searchFiles(itemIndex: number): Promise<IDataObject> {
		const query = this.executeFunctions.getNodeParameter('query', itemIndex) as string;
		const pagination = this.executeFunctions.getNodeParameter('pagination', itemIndex, {}) as IDataObject;
		const category = this.executeFunctions.getNodeParameter('category', itemIndex, 'all') as string;

		if (!query.trim()) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'搜索关键词不能为空',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			query: query.trim(),
			type: 'file',
		};

		// 添加分页参数
		if (pagination.limit) {
			requestBody.limit = pagination.limit;
		}
		if (pagination.marker) {
			requestBody.marker = pagination.marker;
		}

		// 添加文件类型过滤
		if (category && category !== 'all') {
			requestBody.category = category;
		}

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/search', requestBody);

		return {
			items: response.items || [],
			next_marker: response.next_marker,
			total_count: response.items?.length || 0,
			query: query,
		};
	}

	/**
	 * 获取文件下载链接
	 * @param itemIndex - 项目索引
	 * @returns 下载链接信息
	 */
	async getDownloadUrl(itemIndex: number): Promise<IDataObject> {
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;
		const expireSec = this.executeFunctions.getNodeParameter('expireSec', itemIndex, 3600) as number;

		if (!this.validateFileId(fileId)) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'无效的文件ID格式',
				{ itemIndex }
			);
		}

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
			expire_sec: expireSec,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/getDownloadUrl', requestBody);

		return {
			file_id: fileId,
			download_url: response.url,
			expire_time: new Date(Date.now() + expireSec * 1000).toISOString(),
			expire_sec: expireSec,
			...response,
		};
	}

	/**
	 * 批量删除文件
	 * @param fileIds - 文件ID列表
	 * @returns 批量删除结果
	 */
	async batchDeleteFiles(fileIds: string[]): Promise<IDataObject[]> {
		return await this.processBatch(
			fileIds,
			async (fileId) => {
				// 获取驱动器信息
				const driveInfo = await this.getDriveInfo();
				const driveId = driveInfo.default_drive_id;

				const requestBody: IDataObject = {
					drive_id: driveId,
					file_id: fileId,
				};

				try {
					const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', requestBody);
					return {
						success: true,
						file_id: fileId,
						...response,
					};
				} catch (error) {
					return {
						success: false,
						file_id: fileId,
						error: error.message,
					};
				}
			}
		);
	}

	/**
	 * 批量移动文件
	 * @param fileIds - 文件ID列表
	 * @param toParentFileId - 目标父目录ID
	 * @returns 批量移动结果
	 */
	async batchMoveFiles(fileIds: string[], toParentFileId: string): Promise<IDataObject[]> {
		return await this.processBatch(
			fileIds,
			async (fileId) => {
				// 获取驱动器信息
				const driveInfo = await this.getDriveInfo();
				const driveId = driveInfo.default_drive_id;

				const requestBody: IDataObject = {
					drive_id: driveId,
					file_id: fileId,
					to_parent_file_id: toParentFileId,
					check_name_mode: 'auto_rename',
				};

				try {
					const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/move', requestBody);
					return {
						success: true,
						original_file_id: fileId,
						new_file_id: response.file_id,
						...response,
					};
				} catch (error) {
					return {
						success: false,
						file_id: fileId,
						error: error.message,
					};
				}
			}
		);
	}
}