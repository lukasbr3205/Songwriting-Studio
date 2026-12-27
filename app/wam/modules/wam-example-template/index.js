/* eslint-disable no-underscore-dangle */

// SDK
import { WebAudioModule } from '../../sdk/index.js';
// DSP
import WamExampleTemplateNode from './WamExampleTemplateNode.js';
// Stable even when the browser rounds performance.now() across simultaneous loads.
let serial = 0;

/**
 * @param {URL} relativeUrl
 * @returns {string}
 */
const getBaseUrl = (relativeUrl) => {
	const baseUrl = relativeUrl.href.substring(0, relativeUrl.href.lastIndexOf('/'));
	return baseUrl;
};

/**
 * @extends {WebAudioModule<WamExampleTemplateNode>}
 */
export default class WamExampleTemplatePlugin extends WebAudioModule {
	_baseUrl = getBaseUrl(new URL('.', import.meta.url));

	_descriptorUrl = `${this._baseUrl}/descriptor.json`;

	async initialize(state) {
		await this._loadDescriptor();
		return super.initialize(state);
	}

	async createAudioNode(initialState) {
		// DSP is implemented in WamExampleTemplateProcessor.
		await WamExampleTemplateNode.addModules(this.audioContext, this.moduleId);
		const wamExampleTemplateNode = new WamExampleTemplateNode(this, {});
		await wamExampleTemplateNode._initialize();

		// Set initial state if applicable
		if (initialState) wamExampleTemplateNode.setState(initialState);

		return wamExampleTemplateNode;
	}

	_serial = ++serial;

	get instanceId() { return this.moduleId + '-' + this._serial; }

	async createGui() {
		const { createElement } = await import('./Gui/index.js');
		return createElement(this);
	}

	destroyGui(gui) {
		gui.destroy();
	}
}
