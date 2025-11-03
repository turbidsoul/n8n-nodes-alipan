const path = require('path');
const nodeExternals = require('webpack-node-externals');

module.exports = {
  mode: 'production',
  target: 'node',
  entry: {
    // 阿里云盘节点
    'nodes/Alipan/Alipan.node': './nodes/Alipan/Alipan.node.ts',
    // 阿里云盘凭据
    'credentials/AlipanApi.credentials': './credentials/AlipanApi.credentials.ts',
    'credentials/AlipanOAuth2Api.credentials': './credentials/AlipanOAuth2Api.credentials.ts',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    libraryTarget: 'commonjs2',
    clean: true,
  },
  resolve: {
    extensions: ['.ts', '.js'],
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: {
          loader: 'ts-loader',
          options: {
            transpileOnly: true,
            compilerOptions: {
              module: 'commonjs',
              target: 'es2020',
              declaration: false,
              sourceMap: false,
            },
          },
        },
        exclude: /node_modules/,
      },
    ],
  },
  externals: [
    // 排除 n8n 相关的包，这些由 n8n 运行时提供
    nodeExternals({
      allowlist: [
        // 将这些依赖打包进去
        'form-data',
        'mime-types',
        /^(?!n8n-)/,  // 排除所有以 n8n- 开头的包
      ],
    }),
    // 明确排除 n8n 核心包
    'n8n-workflow',
    'n8n-core',
  ],
  optimization: {
    minimize: true,
    splitChunks: false,
  },
  stats: {
    warnings: false,
  },
  performance: {
    hints: false,
  },
  devtool: false,
};