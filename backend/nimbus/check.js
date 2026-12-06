const { checkGroq } = require('./groq');

checkGroq().then(({ ok, code, model, message }) => {
    console.log(`[${code}] ${message} Model: ${model}`);
    process.exitCode = ok ? 0 : 1;
});
