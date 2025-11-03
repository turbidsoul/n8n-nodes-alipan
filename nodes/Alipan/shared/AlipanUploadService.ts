import type { IExecuteFunctions, IDataObject, IBinaryData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { AlipanApiService } from './AlipanApiService';

/**
 * 阿里云盘上传服务类
 * 实现单文件、多文件、分片上传等功能
 */
export class AlipanUploadService extends AlipanApiService {
	constructor(executeFunctions: IExecuteFunctions) {
		super(executeFunctions);
	}

	/**
	 * 单文件上传
	 * @param itemIndex - 项目索引
	 * @returns 上传结果
	 */
	async uploadSingleFile(itemIndex: number): Promise<IDataObject> {
		const fileName = this.executeFunctions.getNodeParameter('fileName', itemIndex) as string;
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;
		const binaryPropertyName = this.executeFunctions.getNodeParameter('binaryPropertyName', itemIndex, 'data') as string;

		// 获取二进制数据
		const inputData = this.executeFunctions.getInputData(itemIndex);
		const binaryData = inputData[0]?.binary;
		if (!binaryData || !binaryData[binaryPropertyName]) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				`未找到二进制数据属性: ${binaryPropertyName}`,
				{ itemIndex }
			);
		}

		const fileData = binaryData[binaryPropertyName];// 获取文件缓冲区
		const fileBuffer = await this.executeFunctions.helpers.getBinaryDataBuffer(itemIndex, binaryPropertyName);
		
		// 计算文件哈希
		const fileHash = await this.generateFileHash(fileBuffer);
		const fileSize = fileBuffer.length;

		// 使用提供的文件名或从二进制数据中获取
		const finalFileName = fileName || fileData.fileName || 'unnamed_file';

		return await this.uploadFile({
			fileName: finalFileName,
			fileBuffer,
			fileSize,
			fileHash,
			parentFileId,
			checkNameMode,
			contentType: fileData.mimeType,
		});
	}

	/**
	 * 多文件上传
	 * @param itemIndex - 项目索引
	 * @returns 上传结果列表
	 */
	async uploadMultipleFiles(itemIndex: number): Promise<IDataObject[]> {
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;
		const concurrency = this.executeFunctions.getNodeParameter('concurrency', itemIndex, 3) as number;

		// 获取二进制数据
		const inputData = this.executeFunctions.getInputData(itemIndex);
		const binaryData = inputData[0]?.binary;

		if (!binaryData) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'未找到二进制数据',
				{ itemIndex }
			);
		}

		const uploadTasks: Array<() => Promise<IDataObject>> = [];

		// 为每个二进制属性创建上传任务
		for (const [propertyName, fileData] of Object.entries(binaryData)) {
			const binaryFileData = fileData as IBinaryData;
			uploadTasks.push(async () => {
				try {
					const fileBuffer = await this.executeFunctions.helpers.getBinaryDataBuffer(itemIndex, propertyName);
					const fileHash = await this.generateFileHash(fileBuffer);
					const fileSize = fileBuffer.length;

					return await this.uploadFile({
						fileName: binaryFileData.fileName || `file_${propertyName}`,
						fileBuffer,
						fileSize,
						fileHash,
						parentFileId,
						checkNameMode,
						contentType: binaryFileData.mimeType,
					});
				} catch (error) {
					return {
						success: false,
						fileName: binaryFileData.fileName || propertyName,
						error: error.message,
					};
				}
			});
		}

		// 并发执行上传任务
		return await this.processBatch(uploadTasks, async (task) => await task(), concurrency);
	}

	/**
	 * 分片上传
	 * @param itemIndex - 项目索引
	 * @returns 上传结果
	 */
	async uploadFileWithChunks(itemIndex: number): Promise<IDataObject> {
		const fileName = this.executeFunctions.getNodeParameter('fileName', itemIndex) as string;
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const checkNameMode = this.executeFunctions.getNodeParameter('checkNameMode', itemIndex, 'auto_rename') as string;
		const chunkSize = this.executeFunctions.getNodeParameter('chunkSize', itemIndex, 10 * 1024 * 1024) as number; // 默认10MB
		const binaryPropertyName = this.executeFunctions.getNodeParameter('binaryPropertyName', itemIndex, 'data') as string;

		// 获取二进制数据
		const inputData = this.executeFunctions.getInputData(itemIndex);
		const binaryData = inputData[0]?.binary;
		if (!binaryData || !binaryData[binaryPropertyName]) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				`未找到二进制数据属性: ${binaryPropertyName}`,
				{ itemIndex }
			);
		}

		const fileData = binaryData[binaryPropertyName] as IBinaryData;
		const fileBuffer = await this.executeFunctions.helpers.getBinaryDataBuffer(itemIndex, binaryPropertyName);
		
		// 计算文件哈希
		const fileHash = await this.generateFileHash(fileBuffer);
		const fileSize = fileBuffer.length;
		const finalFileName = fileName || fileData.fileName || 'unnamed_file';

		// 如果文件小于分片大小，使用普通上传
		if (fileSize <= chunkSize) {
			return await this.uploadFile({
				fileName: finalFileName,
				fileBuffer,
				fileSize,
				fileHash,
				parentFileId,
				checkNameMode,
				contentType: fileData.mimeType,
			});
		}

		// 分片上传
		return await this.uploadFileInChunks({
			fileName: finalFileName,
			fileBuffer,
			fileSize,
			fileHash,
			parentFileId,
			checkNameMode,
			chunkSize,
			contentType: fileData.mimeType,
		});
	}

	/**
	 * 核心文件上传方法
	 * @param options - 上传选项
	 * @returns 上传结果
	 */
	private async uploadFile(options: {
		fileName: string;
		fileBuffer: Buffer;
		fileSize: number;
		fileHash: string;
		parentFileId: string;
		checkNameMode: string;
		contentType?: string;
	}): Promise<IDataObject> {
		const { fileName, fileBuffer, fileSize, fileHash, parentFileId, checkNameMode, contentType } = options;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		// 1. 创建文件
		const createFileBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: parentFileId,
			name: fileName,
			type: 'file',
			check_name_mode: checkNameMode,
			size: fileSize,
			content_hash: fileHash,
			content_hash_name: 'sha1',
		};

		if (contentType) {
			createFileBody.content_type = contentType;
		}

		const createResponse = await this.makeRequest('POST', '/adrive/v1.0/openFile/create', createFileBody);

		// 如果文件已存在且选择跳过，直接返回
		if (createResponse.exist) {
			return {
				success: true,
				file_id: createResponse.file_id,
				fileName,
				message: '文件已存在，跳过上传',
				exist: true,
				...createResponse,
			};
		}

		// 2. 获取上传URL
		const uploadUrl = createResponse.part_info_list?.[0]?.upload_url;
		if (!uploadUrl) {
			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				'获取上传URL失败'
			);
		}

		// 3. 上传文件内容
		try {
			await this.executeFunctions.helpers.httpRequest({
				method: 'PUT',
				url: uploadUrl,
				body: fileBuffer,
				headers: {
					'Content-Type': contentType || 'application/octet-stream',
				},
				returnFullResponse: true,
			});

			// 4. 完成上传
			const completeBody: IDataObject = {
				drive_id: driveId,
				file_id: createResponse.file_id,
				upload_id: createResponse.upload_id,
			};

			const completeResponse = await this.makeRequest('POST', '/adrive/v1.0/openFile/complete', completeBody);

			return {
				success: true,
				file_id: createResponse.file_id,
				fileName,
				fileSize,
				formatted_size: this.formatFileSize(fileSize),
				message: '文件上传成功',
				...completeResponse,
			};

		} catch (error) {
			// 上传失败，尝试删除已创建的文件记录
			try {
				await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', {
					drive_id: driveId,
					file_id: createResponse.file_id,
				});
			} catch (deleteError) {
				// 删除失败不影响主要错误的抛出
			}

			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				`文件上传失败: ${error.message}`
			);
		}
	}

	/**
	 * 分片上传文件
	 * @param options - 分片上传选项
	 * @returns 上传结果
	 */
	private async uploadFileInChunks(options: {
		fileName: string;
		fileBuffer: Buffer;
		fileSize: number;
		fileHash: string;
		parentFileId: string;
		checkNameMode: string;
		chunkSize: number;
		contentType?: string;
	}): Promise<IDataObject> {
		const { fileName, fileBuffer, fileSize, fileHash, parentFileId, checkNameMode, chunkSize, contentType } = options;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		// 计算分片信息
		const totalChunks = Math.ceil(fileSize / chunkSize);
		const partInfoList: IDataObject[] = [];

		for (let i = 0; i < totalChunks; i++) {
			const start = i * chunkSize;
			const end = Math.min(start + chunkSize, fileSize);
			const chunkBuffer = fileBuffer.slice(start, end);
			
			partInfoList.push({
				part_number: i + 1,
				part_size: chunkBuffer.length,
				etag: this.generateFileHash(chunkBuffer),
			});
		}

		// 1. 创建分片上传任务
		const createFileBody: IDataObject = {
			drive_id: driveId,
			parent_file_id: parentFileId,
			name: fileName,
			type: 'file',
			check_name_mode: checkNameMode,
			size: fileSize,
			content_hash: fileHash,
			content_hash_name: 'sha1',
			part_info_list: partInfoList,
		};

		if (contentType) {
			createFileBody.content_type = contentType;
		}

		const createResponse = await this.makeRequest('POST', '/adrive/v1.0/openFile/create', createFileBody);

		// 如果文件已存在且选择跳过，直接返回
		if (createResponse.exist) {
			return {
				success: true,
				file_id: createResponse.file_id,
				fileName,
				message: '文件已存在，跳过上传',
				exist: true,
				...createResponse,
			};
		}

		// 2. 上传各个分片
		const uploadResults: IDataObject[] = [];
		const uploadPromises: Promise<IDataObject>[] = [];

		for (let i = 0; i < totalChunks; i++) {
			const partInfo = createResponse.part_info_list[i];
			const start = i * chunkSize;
			const end = Math.min(start + chunkSize, fileSize);
			const chunkBuffer = fileBuffer.slice(start, end);

			const uploadPromise = this.uploadChunk({
				uploadUrl: partInfo.upload_url,
				chunkBuffer,
				partNumber: i + 1,
				contentType,
			});

			uploadPromises.push(uploadPromise);
		}

		// 等待所有分片上传完成
		try {
			const results = await Promise.all(uploadPromises);
			uploadResults.push(...results);

			// 3. 完成分片上传
			const completeBody: IDataObject = {
				drive_id: driveId,
				file_id: createResponse.file_id,
				upload_id: createResponse.upload_id,
			};

			const completeResponse = await this.makeRequest('POST', '/adrive/v1.0/openFile/complete', completeBody);

			return {
				success: true,
				file_id: createResponse.file_id,
				fileName,
				fileSize,
				formatted_size: this.formatFileSize(fileSize),
				total_chunks: totalChunks,
				chunk_size: chunkSize,
				message: '分片上传成功',
				upload_results: uploadResults,
				...completeResponse,
			};

		} catch (error) {
			// 上传失败，尝试删除已创建的文件记录
			try {
				await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', {
					drive_id: driveId,
					file_id: createResponse.file_id,
				});
			} catch (deleteError) {
				// 删除失败不影响主要错误的抛出
			}

			throw new NodeOperationError(
				this.executeFunctions.getNode(),
				`分片上传失败: ${error.message}`
			);
		}
	}

	/**
	 * 上传单个分片
	 * @param options - 分片上传选项
	 * @returns 上传结果
	 */
	private async uploadChunk(options: {
		uploadUrl: string;
		chunkBuffer: Buffer;
		partNumber: number;
		contentType?: string;
	}): Promise<IDataObject> {
		const { uploadUrl, chunkBuffer, partNumber, contentType } = options;

		const response = await this.executeFunctions.helpers.httpRequest({
			method: 'PUT',
			url: uploadUrl,
			body: chunkBuffer,
			headers: {
				'Content-Type': contentType || 'application/octet-stream',
			},
			returnFullResponse: true,
		});

		return {
			part_number: partNumber,
			size: chunkBuffer.length,
			etag: response.headers.etag,
			success: true,
		};
	}

	/**
	 * 获取上传进度
	 * @param itemIndex - 项目索引
	 * @returns 上传进度信息
	 */
	async getUploadProgress(itemIndex: number): Promise<IDataObject> {
		const uploadId = this.executeFunctions.getNodeParameter('uploadId', itemIndex) as string;
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
			upload_id: uploadId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/getUploadUrl', requestBody);

		return {
			file_id: fileId,
			upload_id: uploadId,
			status: response.status || 'unknown',
			progress: this.calculateUploadProgress(response.part_info_list || []),
			...response,
		};
	}

	/**
	 * 计算上传进度
	 * @param partInfoList - 分片信息列表
	 * @returns 上传进度百分比
	 */
	private calculateUploadProgress(partInfoList: IDataObject[]): number {
		if (!partInfoList || partInfoList.length === 0) {
			return 0;
		}

		const completedParts = partInfoList.filter(part => part.etag).length;
		return Math.round((completedParts / partInfoList.length) * 100);
	}

	/**
	 * 取消上传
	 * @param itemIndex - 项目索引
	 * @returns 取消结果
	 */
	async cancelUpload(itemIndex: number): Promise<IDataObject> {
		const uploadId = this.executeFunctions.getNodeParameter('uploadId', itemIndex) as string;
		const fileId = this.executeFunctions.getNodeParameter('fileId', itemIndex) as string;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		// 删除未完成的上传文件
		const requestBody: IDataObject = {
			drive_id: driveId,
			file_id: fileId,
		};

		const response = await this.makeRequest('POST', '/adrive/v1.0/openFile/delete', requestBody);

		return {
			success: true,
			file_id: fileId,
			upload_id: uploadId,
			message: '上传已取消',
			...response,
		};
	}

	/**
	 * 预检查上传
	 * @param itemIndex - 项目索引
	 * @returns 预检查结果
	 */
	async preCheckUpload(itemIndex: number): Promise<IDataObject> {
		const fileName = this.executeFunctions.getNodeParameter('fileName', itemIndex) as string;
		const parentFileId = this.executeFunctions.getNodeParameter('parentFileId', itemIndex, 'root') as string;
		const fileSize = this.executeFunctions.getNodeParameter('fileSize', itemIndex) as number;
		const fileHash = this.executeFunctions.getNodeParameter('fileHash', itemIndex, '') as string;

		// 获取驱动器信息
		const driveInfo = await this.getDriveInfo();
		const driveId = driveInfo.default_drive_id;

		// 检查存储空间
		const spaceInfo = await this.makeRequest('POST', '/adrive/v1.0/user/getSpaceInfo', {
			drive_id: driveId,
		});

		const availableSpace = spaceInfo.total_size - spaceInfo.used_size;
		const hasEnoughSpace = availableSpace >= fileSize;

		// 检查文件是否已存在
		let fileExists = false;
		if (fileHash) {
			try {
				const searchResult = await this.makeRequest('POST', '/adrive/v1.0/openFile/search', {
					drive_id: driveId,
					query: fileName,
					type: 'file',
				});

				// 检查是否有相同哈希的文件
				fileExists = searchResult.items?.some((item: IDataObject) => 
					item.content_hash === fileHash && item.name === fileName
				) || false;
			} catch (error) {
				// 搜索失败不影响预检查结果
			}
		}

		return {
			file_name: fileName,
			file_size: fileSize,
			formatted_size: this.formatFileSize(fileSize),
			parent_file_id: parentFileId,
			has_enough_space: hasEnoughSpace,
			available_space: availableSpace,
			formatted_available_space: this.formatFileSize(availableSpace),
			file_exists: fileExists,
			can_upload: hasEnoughSpace && !fileExists,
			recommendations: this.getUploadRecommendations(fileSize, hasEnoughSpace, fileExists),
		};
	}

	/**
	 * 获取上传建议
	 * @param fileSize - 文件大小
	 * @param hasEnoughSpace - 是否有足够空间
	 * @param fileExists - 文件是否已存在
	 * @returns 上传建议列表
	 */
	private getUploadRecommendations(fileSize: number, hasEnoughSpace: boolean, fileExists: boolean): string[] {
		const recommendations: string[] = [];

		if (!hasEnoughSpace) {
			recommendations.push('存储空间不足，请清理文件或升级存储容量');
		}

		if (fileExists) {
			recommendations.push('文件已存在，建议使用auto_rename模式或先删除现有文件');
		}

		if (fileSize > 100 * 1024 * 1024) { // 100MB
			recommendations.push('文件较大，建议使用分片上传以提高成功率');
		}

		if (fileSize > 1024 * 1024 * 1024) { // 1GB
			recommendations.push('文件非常大，建议在网络稳定时上传，并启用断点续传');
		}

		if (recommendations.length === 0) {
			recommendations.push('文件检查通过，可以开始上传');
		}

		return recommendations;
	}
}