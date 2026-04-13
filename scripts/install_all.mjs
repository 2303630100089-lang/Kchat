import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const servicesDir = path.join(projectRoot, 'services');
const gatewayDir = path.join(projectRoot, 'api-gateway');
const frontendDir = path.join(projectRoot, 'frontend');

const install = (dir) => {
    console.log(`Installing in ${dir}...`);
    try {
        execSync('npm install', { cwd: dir, stdio: 'inherit' });
    } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        console.error(`Failed in ${dir}: ${message}`);
    }
};

// Install in gateway and frontend
install(gatewayDir);
install(frontendDir);

// Install in each service
if (fs.existsSync(servicesDir)) {
    const services = fs.readdirSync(servicesDir).sort();
    services.forEach(service => {
        const servicePath = path.join(servicesDir, service);
        if (fs.statSync(servicePath).isDirectory() && fs.existsSync(path.join(servicePath, 'package.json'))) {
            install(servicePath);
        }
    });
}
