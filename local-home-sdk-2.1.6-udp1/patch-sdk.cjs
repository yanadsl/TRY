const fs = require('node:fs');
const dir = 'work/local-home-sdk-2.1.6-udp1/';
let app = fs.readFileSync('work/local-home-sdk-2.1.6/app.js','utf8');
function replace(oldText, newText) {
    if (app.split(oldText).length !== 2) throw new Error('Patch anchor missing or ambiguous');
    app = app.replace(oldText, newText);
}
replace('const VERSION = "2.1.6";', 'const VERSION = "2.1.6-udp1";');
replace('const getHAVersionFromProxyDevice =', `const parseUdpDiscovery = (data) => {
    if (typeof data !== "string" || data.length > 256 || !/^(?:[0-9a-f]{2})+$/i.test(data)) return undefined;
    const packet = data.replace(/[0-9a-f]{2}/gi, (byte) => String.fromCharCode(parseInt(byte, 16)));
    const match = /^HA_LOCAL_V1\\|([0-9a-f]{32})\\|(\\d{4}\\.\\d{1,2}\\.\\d{1,3})$/.exec(packet);
    return match ? {uuid: match[1], version: match[2]} : undefined;
};
const getHAVersionFromProxyDevice =`);
replace('return (_b = (_a = dev.scanData) === null || _a === void 0 ? void 0 : _a.mdnsScanData) === null || _b === void 0 ? void 0 : _b.texts;','return ((_b = (_a = dev.scanData) === null || _a === void 0 ? void 0 : _a.mdnsScanData) === null || _b === void 0 ? void 0 : _b.texts) || (dev.scanData && dev.scanData.udpScanData);');
replace('return extractHAVersionFromMdnsRecords(proxyDevice.scanData.mdnsScanData.texts);','if (proxyDevice.scanData.udpScanData) { const result = parseUdpDiscovery(proxyDevice.scanData.udpScanData.data); return result && result.version; }\n    return extractHAVersionFromMdnsRecords(proxyDevice.scanData.mdnsScanData.texts);');
replace('var _a;\n            return extractHAVersionFromMdnsRecords', 'var _a;\n            const udp = request.inputs[0].payload.device.udpScanData;\n            if (udp) { const result = parseUdpDiscovery(udp.data); return result && result.version; }\n            return extractHAVersionFromMdnsRecords');
replace('const deviceToIdentify = request.inputs[0].payload.device;', `const deviceToIdentify = request.inputs[0].payload.device;
    if (deviceToIdentify.udpScanData) {
        const discovery = parseUdpDiscovery(deviceToIdentify.udpScanData.data);
        if (!discovery) throw handler.createError(ErrorCode.DEVICE_NOT_IDENTIFIED, "Invalid HA UDP discovery response");
        const customData = handler.getHassCustomData(deviceManager);
        if (!customData.uuid || discovery.uuid !== customData.uuid) throw handler.createError(ErrorCode.DEVICE_VERIFICATION_FAILED, "UUID does not match.");
        return await handler.forwardRequest("");
    }`);
fs.writeFileSync(dir+'app.js',app);
fs.copyFileSync('work/local-home-sdk-2.1.6/index.html',dir+'index.html');
fs.copyFileSync('work/local-home-sdk-2.1.6/LICENSE',dir+'LICENSE');
