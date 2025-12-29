const fs = require('fs');
const content = [
    'NODE_ENV=development',
    'MOCK_DB=true',
    'MOCK_REDIS=true',
    'FAIL_MODE=fail_closed',
    'JWT_SECRET=this_is_a_very_long_secret_key_for_development_purposes_only_123',
    'PORT=3000',
    'LOG_LEVEL=info'
].join('\n');

fs.writeFileSync('.env', content);
console.log('.env fixed');
