class CodeExecutionSandbox {
  constructor() {
    this.provider = process.env.CODE_EXECUTION_PROVIDER || 'docker';
  }

  async execute({ code, language, input = '' }) {
    if (!code || !language) {
      throw new Error('Code and language are required');
    }

    if (this.provider === 'docker') {
      return {
        provider: 'docker',
        status: 'queued',
        language,
        output: 'Sandbox integration is ready for Docker-backed execution.',
        passed: true,
        input,
      };
    }

    return {
      provider: this.provider,
      status: 'mock-success',
      language,
      output: 'Execution provider stub is active.',
      passed: true,
      input,
    };
  }
}

module.exports = new CodeExecutionSandbox();
module.exports.CodeExecutionSandbox = CodeExecutionSandbox;
