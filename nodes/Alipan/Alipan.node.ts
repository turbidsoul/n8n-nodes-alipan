import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { fileFields, fileOperations } from './resources/file';
import { folderFields, folderOperations } from './resources/folder';
import { uploadFields, uploadOperations } from './resources/upload';

import { AlipanFileService } from './shared/AlipanFileService';
import { AlipanFolderService } from './shared/AlipanFolderService';
import { AlipanUploadService } from './shared/AlipanUploadService';

import {
	getDrives,
	getFolders,
	getFileTypes,
	getSortOptions,
	getCheckNameModes,
} from './listSearch/DriveListSearch';

/**
 * 执行文件操作
 * @param executeFunctions - 执行函数实例
 * @param itemIndex - 数据项索引
 * @returns 操作结果
 */
async function executeFileOperation(executeFunctions: IExecuteFunctions, itemIndex: number): Promise<IDataObject> {
	const operation = executeFunctions.getNodeParameter('operation', itemIndex) as string;
	const fileService = new AlipanFileService(executeFunctions);

	switch (operation) {
		case 'get':
			return await fileService.getFile(itemIndex);
		case 'list':
			return await fileService.listFiles(itemIndex);
		case 'search':
			return await fileService.searchFiles(itemIndex);
		case 'delete':
			return await fileService.deleteFile(itemIndex);
		case 'copy':
			return await fileService.copyFile(itemIndex);
		case 'move':
			return await fileService.moveFile(itemIndex);
		case 'update':
			return await fileService.updateFile(itemIndex);
		case 'getDownloadUrl':
			return await fileService.getDownloadUrl(itemIndex);
		default:
			throw new NodeOperationError(executeFunctions.getNode(), `不支持的文件操作: ${operation}`, {
				itemIndex,
			});
	}
}

/**
 * 执行文件夹操作
 * @param executeFunctions - 执行函数实例
 * @param itemIndex - 数据项索引
 * @returns 操作结果
 */
async function executeFolderOperation(executeFunctions: IExecuteFunctions, itemIndex: number): Promise<IDataObject> {
	const operation = executeFunctions.getNodeParameter('operation', itemIndex) as string;
	const folderService = new AlipanFolderService(executeFunctions);

	switch (operation) {
		case 'create':
			return await folderService.createFolder(itemIndex);
		case 'get':
			return await folderService.getFolder(itemIndex);
		case 'list':
			return await folderService.listFolders(itemIndex);
		case 'update':
			return await folderService.updateFolder(itemIndex);
		case 'delete':
			return await folderService.deleteFolder(itemIndex);
		case 'move':
			return await folderService.moveFolder(itemIndex);
		case 'copy':
			return await folderService.copyFolder(itemIndex);
		case 'getPath':
			return await folderService.getFolderPath(itemIndex);
		case 'getContentsRecursive':
			return await folderService.getFolderContentsRecursive(itemIndex);
		default:
			throw new NodeOperationError(executeFunctions.getNode(), `不支持的文件夹操作: ${operation}`, {
				itemIndex,
			});
	}
}

/**
 * 执行上传操作
 * @param executeFunctions - 执行函数实例
 * @param itemIndex - 数据项索引
 * @returns 操作结果
 */
async function executeUploadOperation(executeFunctions: IExecuteFunctions, itemIndex: number): Promise<IDataObject | IDataObject[]> {
	const operation = executeFunctions.getNodeParameter('operation', itemIndex) as string;
	const uploadService = new AlipanUploadService(executeFunctions);

	switch (operation) {
		case 'singleFile':
			return await uploadService.uploadSingleFile(itemIndex);
		case 'multipleFiles':
			return await uploadService.uploadMultipleFiles(itemIndex);
		case 'chunkedUpload':
			return await uploadService.uploadFileWithChunks(itemIndex);
		case 'getProgress':
			return await uploadService.getUploadProgress(itemIndex);
		case 'cancel':
			return await uploadService.cancelUpload(itemIndex);
		case 'preCheck':
			return await uploadService.preCheckUpload(itemIndex);
		default:
			throw new NodeOperationError(executeFunctions.getNode(), `不支持的上传操作: ${operation}`, {
				itemIndex,
			});
	}
}

/**
 * 阿里云盘N8N节点
 * 提供与阿里云盘API的完整集成功能
 */
export class Alipan implements INodeType {
	description: INodeTypeDescription = {
		displayName: '阿里云盘',
		name: 'alipan',
		icon: 'file:alipan.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: '与阿里云盘API进行交互，支持文件上传、下载、管理等操作',
		defaults: {
			name: '阿里云盘',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'alipanApi',
				required: false,
			},
			{
				name: 'alipanOAuth2Api',
				required: false,
			},
		],
		requestDefaults: {
			baseURL: 'https://openapi.alipan.com',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: '资源',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: '文件',
						value: 'file',
					},
					{
						name: '文件夹',
						value: 'folder',
					},
					{
						name: '上传',
						value: 'upload',
					},
				],
				default: 'file',
			},
			...fileOperations,
			...fileFields,
			...folderOperations,
			...folderFields,
			...uploadOperations,
			...uploadFields,
		],
	};

	methods = {
		listSearch: {
			getDrives,
			getFolders,
			getFileTypes,
			getSortOptions,
			getCheckNameModes,
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const resource = this.getNodeParameter('resource', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				let responseData: IDataObject | IDataObject[] = {};

				if (resource === 'file') {
				responseData = await executeFileOperation(this, i);
			} else if (resource === 'folder') {
				responseData = await executeFolderOperation(this, i);
			} else if (resource === 'upload') {
				responseData = await executeUploadOperation(this, i);
			} else {
				throw new NodeOperationError(this.getNode(), `不支持的资源类型: ${resource}`, {
					itemIndex: i,
				});
			}

				// 处理返回数据，支持单个对象或数组
				if (Array.isArray(responseData)) {
					// 如果返回的是数组，为每个项目创建一个节点执行数据
					responseData.forEach((item) => {
						returnData.push({
							json: item,
							pairedItem: {
								item: i,
							},
						});
					});
				} else {
					// 如果返回的是单个对象
					returnData.push({
						json: responseData,
						pairedItem: {
							item: i,
						},
					});
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message,
						},
						pairedItem: {
							item: i,
						},
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}