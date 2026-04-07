# Agent Harness Framework

基于 Anthropic "Effective Harnesses for Long-Running Agents" 文章的通用 Agent Harness 框架。

## 核心概念

### 问题
Agent 在离散会话中工作，每个新会话开始时没有之前的记忆。需要一种方式桥接上下文窗口之间的间隙。

### 解决方案：双部分架构

1. **Initializer Agent**：首次会话时设置环境
   - 创建 `init.sh` 脚本
   - 创建 `feature_list.json`（所有功能初始标记为 `passes: false`）
   - 创建 `claude-progress.txt`（进度日志）
   - 创建初始 git 提交

2. **Coding Agent**：每个后续会话增量推进
   - 每次只做一个功能
   - 留下干净的代码状态
   - 使用描述性提交信息
   - 更新进度文件

## 项目结构

```
agent-harness/
├── src/
│   ├── core/              # 核心组件
│   │   ├── types.ts       # 类型定义
│   │   ├── StateManager.ts # 状态管理
│   │   ├── GitManager.ts  # Git 操作
│   │   └── SessionRunner.ts # 会话编排
│   ├── agents/            # Agent 实现
│   │   ├── AgentProtocol.ts
│   │   ├── InitializerAgent.ts
│   │   └── CodingAgent.ts
│   └── testing/           # 测试策略
│       ├── TestingStrategy.ts
│       ├── PuppeteerStrategy.ts
│       └── CLIStrategy.ts
└── examples/
    ├── cli-agent/         # CLI Agent 示例
    └── todo-app/          # 示例项目
```

## 快速开始

```typescript
import { SessionRunner } from './src/core/SessionRunner';
import { StateManager } from './src/core/StateManager';
import { GitManager } from './src/core/GitManager';
import { CliAgent } from './examples/cli-agent/CliAgent';
import { HarnessConfig } from './src/core/types';

const config: HarnessConfig = {
  projectPath: '/path/to/project',
  projectName: 'my-app',
  // ... 其他配置
};

const stateManager = new StateManager(config);
const gitManager = new GitManager(config.projectPath, config.commitPrefix);
const agent = new CliAgent(async (cmd) => {
  // 执行命令
  return `[OK] ${cmd}`;
});

const runner = new SessionRunner(config, stateManager, gitManager, agent);
await runner.run();
```

## 关键设计原则

1. **可逆性**：所有变更通过 git 追踪，支持回滚
2. **增量进度**：每次会话一个 feature，代码保持可合并状态
3. **只读测试**：Agent 只能修改 `passes` 字段，不能编辑/删除测试
4. **可插拔**：Agent 和 TestingStrategy 都是接口，可替换实现
5. **状态隔离**：框架状态与 Agent 输出分离

## 核心类型

### Feature
```typescript
interface Feature {
  id: string;
  category: 'functional' | 'performance' | 'security' | 'ux';
  description: string;
  steps: string[];
  passes: boolean;
  priority: number;
}
```

### HarnessConfig
```typescript
interface HarnessConfig {
  projectPath: string;
  projectName: string;
  featureListPath: string;
  progressLogPath: string;
  initScriptPath: string;
  autoCommit: boolean;
  commitPrefix: string;
  agentType: string;
  testingStrategy: string;
}
```

## 会话生命周期

```
[会话开始]
    |
    v
1. 运行 pwd 查看目录
2. 读取 git 日志
3. 读取进度文件
4. 读取 feature_list.json
5. 选择最高优先级的未完成功能
    |
    v
[执行功能]
    |
    v
[运行测试（如果配置）]
    |
    v
[确保干净状态]
    |
    v
[提交更改]
    |
    v
[会话结束]
```

## 开发

```bash
# 构建
npm run build

# 运行示例
npm run example

# 监听模式
npm run watch
```
