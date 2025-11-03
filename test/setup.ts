/**
 * Jest测试环境设置
 */

// 设置测试超时时间
jest.setTimeout(30000);

// 模拟环境变量
process.env.NODE_ENV = 'test';

// 全局测试工具函数
(global as any).mockExecuteFunctions = () => ({
	getNodeParameter: jest.fn(),
	getCredentials: jest.fn(),
	helpers: {
		request: jest.fn(),
	},
	getNode: jest.fn(() => ({ name: 'Test Node' })),
	continueOnFail: jest.fn(() => false),
	getInputData: jest.fn(() => [{ json: {} }]),
});

// 清理函数
afterEach(() => {
	jest.clearAllMocks();
});

export {};