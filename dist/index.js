"use strict";
// Main exports for agent-harness
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLIStrategy = exports.PuppeteerStrategy = exports.BaseTestingStrategy = exports.CodingAgent = exports.InitializerAgent = exports.BaseAgent = exports.SessionRunner = exports.GitManager = exports.StateManager = void 0;
// Core
__exportStar(require("./core/types"), exports);
var StateManager_1 = require("./core/StateManager");
Object.defineProperty(exports, "StateManager", { enumerable: true, get: function () { return StateManager_1.StateManager; } });
var GitManager_1 = require("./core/GitManager");
Object.defineProperty(exports, "GitManager", { enumerable: true, get: function () { return GitManager_1.GitManager; } });
var SessionRunner_1 = require("./core/SessionRunner");
Object.defineProperty(exports, "SessionRunner", { enumerable: true, get: function () { return SessionRunner_1.SessionRunner; } });
// Agents
var AgentProtocol_1 = require("./agents/AgentProtocol");
Object.defineProperty(exports, "BaseAgent", { enumerable: true, get: function () { return AgentProtocol_1.BaseAgent; } });
var InitializerAgent_1 = require("./agents/InitializerAgent");
Object.defineProperty(exports, "InitializerAgent", { enumerable: true, get: function () { return InitializerAgent_1.InitializerAgent; } });
var CodingAgent_1 = require("./agents/CodingAgent");
Object.defineProperty(exports, "CodingAgent", { enumerable: true, get: function () { return CodingAgent_1.CodingAgent; } });
// Testing
var TestingStrategy_1 = require("./testing/TestingStrategy");
Object.defineProperty(exports, "BaseTestingStrategy", { enumerable: true, get: function () { return TestingStrategy_1.BaseTestingStrategy; } });
var PuppeteerStrategy_1 = require("./testing/PuppeteerStrategy");
Object.defineProperty(exports, "PuppeteerStrategy", { enumerable: true, get: function () { return PuppeteerStrategy_1.PuppeteerStrategy; } });
var CLIStrategy_1 = require("./testing/CLIStrategy");
Object.defineProperty(exports, "CLIStrategy", { enumerable: true, get: function () { return CLIStrategy_1.CLIStrategy; } });
//# sourceMappingURL=index.js.map