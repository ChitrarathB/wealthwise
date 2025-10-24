let sessionId = null;
let mediaRecorder = null;
let recordedChunks = [];
let totalSteps = 13;

const el = (id) => document.getElementById(id);

function setTextIfPresent(id, value) {
	const node = document.getElementById(id);
	if (!node) return;
	const tag = node.tagName && node.tagName.toLowerCase();
	if (tag === 'input' || tag === 'select' || tag === 'textarea') {
		node.value = (value === null || value === undefined) ? '' : value;
	} else {
		node.textContent = value;
	}
}

function appendMessage(role, text) {
	const wrap = document.createElement('div');
	wrap.className = `msg ${role}`;
	const bubble = document.createElement('div');
	bubble.className = 'bubble';
	bubble.textContent = text;
	wrap.appendChild(bubble);
	el('messages').appendChild(wrap);
	el('messages').scrollTop = el('messages').scrollHeight;
}

/* ------------------ Public categorizer helper ------------------ */
function buildPublicCategorizerPayload() {
	const get = (id) => document.getElementById(id)?.value;
	const nameInput = get('input_name') || '';
	const customerId = nameInput ? String(nameInput).replace(/\s+/g, '_').toUpperCase() : 'PUBLIC_001';
	const age = Number(get('input_age') || 0);
	const marital = get('input_marital_status') || 'Married';
	const gender = get('input_gender') || 'Male';
	const activeIncome = Number(get('input_active_income') || 0);
	const propValue = Number(get('input_property_value') || 0);
	const propRoi = parseFloat(get('input_property_roi') || 0);
	const mortgage = Number(get('input_mortgage_value') || 0);
	const totalNetworth = Number(get('input_total_networth') || 0);
	const netCashflow = Number(get('input_net_cashflow') || 0);
	const dependentsCount = Number(get('input_dependents_count') || 0);

	const payload = [{
		Customer_ID: customerId,
		'Personal Details': {
			Age: age,
			'Marital Status': marital,
			Gender: gender
		},
		'Financial Details': {
			Income: [{ Income_Type: 'Active', Amount: activeIncome }],
			Assets: [{ 'Asset Type': 'Residential Property', 'Current Value': propValue, 'Return on Investment': propRoi }],
			Liabilities: [{ 'Liability Type': 'Mortgage', 'Current Value': mortgage }],
			Derived: { Total_Networth: totalNetworth, Net_Cashflow: netCashflow }
		},
		Dependents: Array.from({ length: Math.max(0, dependentsCount) }).map(() => ({ Relationship: 'Child' }))
	}];

	return payload;
}

async function publicSendToCategorizer() {
	const btn = document.getElementById('public_send_to_categorizer');
	const result = document.getElementById('public_categorizer_result');
	btn.disabled = true;
	btn.textContent = 'Sending...';
	result.style.display = 'none';
	result.innerHTML = '';
	try {
		const payload = buildPublicCategorizerPayload();
		const resp = await fetch('http://localhost:9000/api/categorize', {
			method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
		});
		if (!resp.ok) throw new Error('Server ' + resp.status);
		const data = await resp.json();
		result.style.display = 'block';
		result.innerHTML = '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
	} catch (err) {
		result.style.display = 'block';
		result.innerHTML = '<strong>Error:</strong> ' + String(err);
	} finally {
		btn.disabled = false;
		btn.textContent = 'Send to Categorizer';
	}
}

function publicFillDemo() {
	// Fill fields with reasonable demo values
	document.getElementById('input_name').value = 'Sarah Chen';
	document.getElementById('input_age').value = 35;
	document.getElementById('input_marital_status').value = 'Married';
	document.getElementById('input_gender').value = 'Male';
	document.getElementById('input_active_income').value = 5000;
	document.getElementById('input_property_value').value = 300000;
	document.getElementById('input_property_roi').value = 0.05;
	document.getElementById('input_mortgage_value').value = 200000;
	document.getElementById('input_total_networth').value = 1500000;
	document.getElementById('input_net_cashflow').value = 2000;
	document.getElementById('input_dependents_count').value = 1;
}

// Wire public buttons after DOM load
document.addEventListener('DOMContentLoaded', () => {
	const send = document.getElementById('public_send_to_categorizer');
	if (send) send.addEventListener('click', publicSendToCategorizer);
	const demo = document.getElementById('public_fill_demo');
	if (demo) demo.addEventListener('click', publicFillDemo);
	// update header display with name as user types
	const nameField = document.getElementById('input_name');
	const topName = document.getElementById('top_profile_name');
	if (nameField && topName) {
		const updateTop = () => {
			const v = nameField.value?.trim();
			if (v) {
				topName.textContent = v;
				topName.style.display = 'inline-block';
			} else {
				topName.textContent = 'Guest';
				// keep the profile pill visible even when no name is entered
				topName.style.display = 'inline-block';
			}
		};
		nameField.addEventListener('input', updateTop);
		// initialize
		updateTop();
	}
});

function updateProfileUI(p, step, completed) {
	// Update profile fields
	setTextIfPresent('household_size', p?.household_size ?? '—');
	setTextIfPresent('monthly_income_sgd', p?.monthly_income_sgd ? `$${p.monthly_income_sgd}` : '—');
	setTextIfPresent('housing_type', p?.housing_type ?? '—');
	setTextIfPresent('dependents', p?.dependents ?? '—');
	setTextIfPresent('monthly_expenses_sgd', p?.monthly_expenses_sgd ? `$${p.monthly_expenses_sgd}` : '—');
	setTextIfPresent('savings_sgd', p?.savings_sgd ? `$${p.savings_sgd}` : '—');
	setTextIfPresent('cpf_employee_percent', p?.cpf_employee_percent ? `${p.cpf_employee_percent}%` : '—');
	setTextIfPresent('liabilities_mortgage_sgd', p?.liabilities_mortgage_sgd ? `$${p.liabilities_mortgage_sgd}` : '—');
	setTextIfPresent('risk_tolerance', p?.risk_tolerance ?? '—');
	setTextIfPresent('invest_horizon_years', p?.invest_horizon_years ?? '—');
	setTextIfPresent('monthly_invest_sgd', p?.monthly_invest_sgd ? `$${p.monthly_invest_sgd}` : '—');
	const instruments = Array.isArray(p?.preferred_instruments) ? p.preferred_instruments.join(', ') : (p?.preferred_instruments ?? '—');
	setTextIfPresent('preferred_instruments', instruments);
	setTextIfPresent('investment_goal', p?.investment_goal ?? '—');

	// Update status
	const statusText = completed ? '✅ Profile Complete' : `Question ${Math.min(step + 1, totalSteps)} of ${totalSteps}`;
	setTextIfPresent('status_badge', statusText);

	// Update progress bar
	const pct = completed ? 100 : Math.round(((step) / Math.max(1, totalSteps)) * 100);
	const bar = document.getElementById('progressBar');
	if (bar) bar.style.width = pct + '%';

	// Compute metrics
	const income = Number(p?.monthly_income_sgd ?? 0) || 0;
	const expenses = Number(p?.monthly_expenses_sgd ?? 0) || 0;
	const monthlyInvest = Number(p?.monthly_invest_sgd ?? 0) || 0;
	const netMonthly = income - expenses - monthlyInvest;
	setTextIfPresent('metric_net_monthly', netMonthly ? `$${netMonthly.toLocaleString()}` : '—');
	const savingsRate = income ? Math.max(0, Math.min(100, Math.round(((monthlyInvest) / income) * 100))) : null;
	setTextIfPresent('metric_savings_rate', savingsRate != null ? `${savingsRate}%` : '—');
	setTextIfPresent('metric_risk', p?.risk_tolerance ? String(p.risk_tolerance).charAt(0).toUpperCase() + String(p.risk_tolerance).slice(1) : '—');
	
	// Auto-switch to Analysis tab when profile is complete
	if (completed && currentTab === 'chat') {
		setTimeout(() => {
			switchTab('analysis');
			toast('✨ Profile complete! View your financial analysis.');
		}, 1000);
	}
}

async function initSession() {
	setTextIfPresent('status_badge', 'Starting...');
	setTextIfPresent('recIndicator', 'Initializing...');
	
	const res = await fetch('/api/session', { method: 'POST' });
    if (!res.ok) throw new Error('session_http_' + res.status);
    const data = await res.json();
    if (!data || !data.sessionId) throw new Error('session_invalid_response');
	
    sessionId = data.sessionId;
    if (data.totalSteps) totalSteps = data.totalSteps;
    if (data.profile) updateProfileUI(data.profile, data.currentStep, data.completed);
    if (data.assistantText) appendMessage('assistant', data.assistantText);
	
	// Auto-play greeting
    if (data.audio) {
        const rec = document.getElementById('recIndicator');
		if (rec) {
			rec.textContent = 'Speaking...';
			rec.classList.add('speaking');
		}
		try {
        await playBase64Wav(data.audio);
		} catch (e) {
			console.log('Audio autoplay blocked (expected)');
		}
		if (rec) {
			rec.textContent = 'Ready';
			rec.classList.remove('speaking');
		}
	}
	
	// Enable controls
    el('recordBtn').disabled = false;
    el('sendBtn').disabled = false;
	el('textInput').disabled = false;
	
	setTextIfPresent('status_badge', 'Question 1 of ' + totalSteps);
	toast('🎙️ Voice assistant ready! Hold the button to speak.');
	
	// Show demo button
	const demoBtn = el('demoBtn');
	if (demoBtn) {
		demoBtn.style.display = 'block';
		demoBtn.addEventListener('click', loadDemoProfile);
	}
}

async function loadDemoProfile() {
	if (!sessionId) {
		toast('❌ Please start a session first');
		return;
	}
	
	try {
		const demoBtn = el('demoBtn');
		if (demoBtn) {
			demoBtn.textContent = '⏳ Loading...';
			demoBtn.disabled = true;
		}
		
		const res = await fetch('/api/demo-profile', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ sessionId })
		});
		
		const data = await res.json();
		
		if (res.ok && data.ok) {
			updateProfileUI(data.profile, 13, true);
			appendMessage('assistant', 'Demo profile loaded! Family of 4, $12K monthly income, $85K savings. Let me analyze your financial future...');
			toast('✅ ' + data.message);
			
			// Hide demo button after loading
			if (demoBtn) {
				demoBtn.style.display = 'none';
			}
			
			// Auto-switch to analysis tab
			setTimeout(() => {
				switchTab('analysis');
			}, 1500);
		} else {
			toast('❌ Failed to load demo data');
			if (demoBtn) {
				demoBtn.textContent = '⚡ Load Demo Data';
				demoBtn.disabled = false;
			}
		}
	} catch (e) {
		console.error('Error loading demo:', e);
		toast('❌ Error loading demo data');
		const demoBtn = el('demoBtn');
		if (demoBtn) {
			demoBtn.textContent = '⚡ Load Demo Data';
			demoBtn.disabled = false;
		}
	}
}

function playBase64Wav(base64) {
	return new Promise((resolve, reject) => {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	const blob = new Blob([bytes], { type: 'audio/wav' });
	const url = URL.createObjectURL(blob);
	const audio = new Audio(url);
		audio.onended = resolve;
		audio.onerror = resolve;
		audio.play().catch((err) => {
			console.log('Audio play prevented:', err);
			reject(err);
		});
	});
}

async function startRecording() {
	if (!navigator.mediaDevices?.getUserMedia) {
		toast('❌ Microphone access not available');
		return;
	}
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/ogg'
    ];
    let selectedType = '';
    for (const t of preferredTypes) {
        if (MediaRecorder.isTypeSupported(t)) { selectedType = t; break; }
    }
    mediaRecorder = new MediaRecorder(stream, selectedType ? { mimeType: selectedType } : undefined);
	mediaRecorder.ondataavailable = (e) => {
		if (e.data && e.data.size > 0) recordedChunks.push(e.data);
	};
	mediaRecorder.onstop = onRecordingStop;
	mediaRecorder.start();
	setTextIfPresent('recIndicator', 'Recording...');
	el('recordBtn').classList.add('recording');
	el('recordBtn').textContent = '⏺ Recording...';
}

async function stopRecording() {
	if (mediaRecorder && mediaRecorder.state !== 'inactive') {
		mediaRecorder.stop();
		mediaRecorder.stream.getTracks().forEach(track => track.stop());
	}
	setTextIfPresent('recIndicator', 'Processing...');
	el('recordBtn').classList.remove('recording');
	el('recordBtn').textContent = '🎤 Hold to Talk';
}

async function onRecordingStop() {
    const type = mediaRecorder && mediaRecorder.mimeType ? mediaRecorder.mimeType : 'audio/webm';
    const extension = type.includes('ogg') ? 'ogg' : 'webm';
    const blob = new Blob(recordedChunks, { type });
	appendMessage('user', 'Speaking...');
	const placeholder = el('messages').lastChild.querySelector('.bubble');

	const fd = new FormData();
	fd.append('sessionId', sessionId);
    fd.append('audio', blob, `input.${extension}`);
	
	try {
	const res = await fetch('/api/ingest-audio', { method: 'POST', body: fd });
	const data = await res.json();
	placeholder.textContent = data.transcript || '[unrecognized]';
	if (data.assistantText) appendMessage('assistant', data.assistantText);
	if (data.profile) updateProfileUI(data.profile, data.currentStep, data.completed);
		
		if (data.audio) {
			const rec = document.getElementById('recIndicator');
			if (rec) {
				rec.textContent = 'Speaking...';
				rec.classList.add('speaking');
			}
			await playBase64Wav(data.audio);
			if (rec) {
				rec.textContent = 'Ready';
				rec.classList.remove('speaking');
			}
		}
	} catch (e) {
		console.error('Error:', e);
		toast('❌ Failed to process audio. Please try again.');
	}
	
	setTextIfPresent('recIndicator', 'Ready');
}

    async function sendText() {
        if (!sessionId) return;
	const text = el('textInput').value.trim();
        if (!text) return;
	el('textInput').value = '';
        appendMessage('user', text);
	
	try {
		const res = await fetch('/api/ingest-text', { 
			method: 'POST', 
			headers: { 'Content-Type': 'application/json' }, 
			body: JSON.stringify({ sessionId, text }) 
		});
        const data = await res.json();
        if (data.assistantText) appendMessage('assistant', data.assistantText);
        if (data.profile) updateProfileUI(data.profile, data.currentStep, data.completed);
		
		if (data.audio) {
			const rec = document.getElementById('recIndicator');
			if (rec) {
				rec.textContent = 'Speaking...';
				rec.classList.add('speaking');
			}
			await playBase64Wav(data.audio);
			if (rec) {
				rec.textContent = 'Ready';
				rec.classList.remove('speaking');
			}
		}
	} catch (e) {
		console.error('Error:', e);
		toast('❌ Failed to send message. Please try again.');
	}
}

function wireControls() {
	const btn = el('recordBtn');
	const send = el('sendBtn');
	const input = el('textInput');

	btn.addEventListener('mousedown', startRecording);
	btn.addEventListener('touchstart', (e) => { e.preventDefault(); startRecording(); });
	btn.addEventListener('mouseup', stopRecording);
	btn.addEventListener('mouseleave', () => { if (mediaRecorder && mediaRecorder.state === 'recording') stopRecording(); });
	btn.addEventListener('touchend', (e) => { e.preventDefault(); stopRecording(); });

    send.addEventListener('click', sendText);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendText(); });

	// Modal-based inline edits
    const grid = document.getElementById('profileGrid');
    const modal = document.getElementById('editModal');
    const editInput = document.getElementById('editInput');
    const editTitle = document.getElementById('editTitle');
    const editHint = document.getElementById('editHint');
    const editSave = document.getElementById('editSave');
    const editCancel = document.getElementById('editCancel');
    const editClose = document.getElementById('editClose');
    let editField = null;

    function openModal(field, current) {
        editField = field;
		editTitle.textContent = `Edit ${field.replace(/_/g, ' ')}`;
		editInput.value = current === '—' ? '' : current.replace(/[$,]/g, '');
		const numericFields = ['household_size', 'monthly_income_sgd', 'dependents', 'monthly_expenses_sgd', 'savings_sgd', 'cpf_employee_percent', 'liabilities_mortgage_sgd', 'invest_horizon_years', 'monthly_invest_sgd'];
        editHint.textContent = numericFields.includes(field) ? 'Enter a number' : (field === 'preferred_instruments' ? 'Comma-separated (e.g., stocks, ETFs)' : '');
		modal.setAttribute('aria-hidden', 'false');
        editInput.focus();
    }

    function closeModal() {
		modal.setAttribute('aria-hidden', 'true');
        editField = null;
    }

    function coerce(field, value) {
		const numericFields = ['household_size', 'monthly_income_sgd', 'dependents', 'monthly_expenses_sgd', 'savings_sgd', 'cpf_employee_percent', 'liabilities_mortgage_sgd', 'invest_horizon_years', 'monthly_invest_sgd'];
        if (numericFields.includes(field)) {
			const n = Number(String(value).replace(/[^0-9.\-]/g, ''));
			if (Number.isNaN(n)) return { ok: false };
			return { ok: true, value: n };
        }
        if (field === 'preferred_instruments') {
			return { ok: true, value: value.split(',').map(s => s.trim()).filter(Boolean) };
        }
		return { ok: true, value };
    }

    async function saveEdit() {
        if (!editField || !sessionId) return;
        const raw = editInput.value.trim();
        const parsed = coerce(editField, raw);
		if (!parsed.ok) { toast('❌ Please enter a valid value'); return; }
		const payload = {}; 
		payload[editField] = parsed.value;
		
		try {
			const res = await fetch('/api/profile-update', { 
				method: 'POST', 
				headers: { 'Content-Type': 'application/json' }, 
				body: JSON.stringify({ sessionId, fields: payload }) 
			});
        const data = await res.json();
			if (!res.ok || !data?.ok) { toast('❌ Update failed'); return; }
        updateProfileUI(data.profile, 0, false);
			toast('✅ Updated - Analysis refreshing...');
        closeModal();
			
			// Auto-refresh analysis if on analysis tab
			if (currentTab === 'analysis') {
				setTimeout(() => {
					loadAnalysis();
					toast('📊 Analysis updated with new values!');
				}, 300);
			}
		} catch (e) {
			console.error('Error:', e);
			toast('❌ Update failed');
		}
    }

    if (grid) {
        grid.addEventListener('click', (e) => {
            const node = e.target.closest('.profile-value.editable');
			if (!node) return;
			if (!sessionId) {
				toast('⚠️ Please start a session first');
				return;
			}
            const field = node.getAttribute('data-field');
            const current = String(node.textContent || '').trim();
            openModal(field, current);
        });
    }
    editSave.addEventListener('click', saveEdit);
    editCancel.addEventListener('click', closeModal);
    editClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target.classList.contains('modal-backdrop')) closeModal(); });
}

function toast(msg) {
    const c = document.getElementById('toasts');
    if (!c) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    c.appendChild(t);
	setTimeout(() => { t.remove(); }, 3000);
}

// Tab switching
let currentTab = 'chat';
let cumulativeChart = null;
let incomeChart = null;
let expensesChart = null;
let investmentChart = null;
let currentPeriod = 50;

function switchTab(tabName) {
    currentTab = tabName;
    
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
	document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
	document.getElementById(`${tabName}-tab`)?.classList.add('active');
    
    // Load tab-specific data
    if (tabName === 'analysis' && sessionId) {
        loadAnalysis();
    } else if (tabName === 'scenarios' && sessionId) {
        loadScenarios();
    }
}

async function loadAnalysis() {
	const container = document.getElementById('analysis-content');
	
	// Show loading state
	container.innerHTML = `
		<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px 20px;">
			<div style="width: 48px; height: 48px; border: 4px solid #e2e8f0; border-top-color: #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 16px;"></div>
			<div style="color: #64748b; font-size: 16px; font-weight: 500;">Loading your financial analysis...</div>
		</div>
		<style>
			@keyframes spin {
				from { transform: rotate(0deg); }
				to { transform: rotate(360deg); }
			}
		</style>
	`;
	
	try {
		const response = await fetch(`/api/analysis?sessionId=${sessionId}`);
        const data = await response.json();
        
        if (response.ok) {
			renderAnalysis(data);
        } else {
			container.innerHTML = '<p style="text-align: center; color: #64748b; padding: 40px;">Unable to load analysis. Please complete your profile first.</p>';
        }
    } catch (error) {
		console.error('Error loading analysis:', error);
		container.innerHTML = '<p style="text-align: center; color: #ef4444; padding: 40px;">Error loading analysis.</p>';
	}
}

function renderAnalysis(data) {
	const container = document.getElementById('analysis-content');
	
	container.innerHTML = `
		<!-- Edit Tip -->
		<div style="background: linear-gradient(135deg, #eff6ff, #dbeafe); border: 1px solid #3b82f6; border-radius: 12px; padding: 16px; margin-bottom: 24px; display: flex; align-items: center; gap: 12px;">
			<div style="font-size: 24px;">💡</div>
			<div style="flex: 1;">
				<div style="font-weight: 600; color: #1e40af; margin-bottom: 4px;">Live Analysis</div>
				<div style="font-size: 14px; color: #1d4ed8;">Click any profile value in the sidebar to edit. Analysis updates automatically!</div>
			</div>
		</div>
		
		<!-- Summary Cards -->
		<div class="summary-grid" style="margin-bottom: 32px;">
			<div class="summary-card">
				<h4>Current Net Worth</h4>
				<p class="summary-value">$${Math.round(data.summary.currentNetWorth / 1000)}K</p>
			</div>
			<div class="summary-card">
				<h4>10-Year Projection</h4>
				<p class="summary-value">$${Math.round(data.summary.projectedNetWorth_10 / 1000)}K</p>
			</div>
			<div class="summary-card">
				<h4>20-Year Projection</h4>
				<p class="summary-value">$${Math.round(data.summary.projectedNetWorth_20 / 1000)}K</p>
			</div>
			<div class="summary-card">
				<h4>50-Year Projection</h4>
				<p class="summary-value">$${(data.summary.projectedNetWorth_50 / 1000000).toFixed(1)}M</p>
			</div>
		</div>
        
		<!-- Period Selector -->
		<div class="period-selector" style="margin-bottom: 24px;">
			<button class="period-btn" data-period="10">10 Years</button>
			<button class="period-btn" data-period="20">20 Years</button>
			<button class="period-btn" data-period="30">30 Years</button>
			<button class="period-btn" data-period="40">40 Years</button>
			<button class="period-btn active" data-period="50">50 Years</button>
        </div>
        
		<!-- Charts Grid -->
		<div style="display: grid; gap: 24px; margin-bottom: 24px;">
			<!-- Cumulative Overview Chart -->
			<div class="chart-container" style="height: 450px;">
				<canvas id="cumulativeChart"></canvas>
			</div>
			
			<!-- Three Individual Charts -->
			<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 24px;">
				<!-- Income Chart -->
				<div class="chart-container" style="height: 350px;">
					<canvas id="incomeChart"></canvas>
				</div>
    
				<!-- Expenses Chart -->
				<div class="chart-container" style="height: 350px;">
					<canvas id="expensesChart"></canvas>
        </div>
        
				<!-- Investment Growth Chart -->
				<div class="chart-container" style="height: 350px;">
					<canvas id="investmentChart"></canvas>
				</div>
			</div>
        </div>
        
		<!-- Key Insights -->
		<div class="analysis-summary">
			<h4 style="margin: 0 0 16px 0; font-size: 18px;">Key Insights</h4>
			<div class="insights-grid" style="display: grid; gap: 16px;">
				${data.summary.firstMillionYear ? `
					<div class="insight-card" style="padding: 16px; background: #d1fae5; border-radius: 12px; border: 1px solid #10b981;">
						<div style="font-size: 28px; margin-bottom: 8px;">🎯</div>
						<div style="font-weight: 600; color: #065f46;">First Million in ${data.summary.firstMillionYear} Years</div>
						<div style="font-size: 13px; color: #047857; margin-top: 4px;">On track to reach millionaire status!</div>
                        </div>
				` : ''}
				${data.summary.retirementReadyYear ? `
					<div class="insight-card" style="padding: 16px; background: #dbeafe; border-radius: 12px; border: 1px solid #3b82f6;">
						<div style="font-size: 28px; margin-bottom: 8px;">🏖️</div>
						<div style="font-weight: 600; color: #1e40af;">Retirement Ready in ${data.summary.retirementReadyYear} Years</div>
						<div style="font-size: 13px; color: #1d4ed8; margin-top: 4px;">Based on ${data.recommendations.retirementTarget.toLocaleString()} SGD target</div>
            </div>
				` : ''}
				<div class="insight-card" style="padding: 16px; background: #fef3c7; border-radius: 12px; border: 1px solid #f59e0b;">
					<div style="font-size: 28px; margin-bottom: 8px;">💰</div>
					<div style="font-weight: 600; color: #92400e;">Savings Rate: ${data.summary.savingsRate}%</div>
					<div style="font-size: 13px; color: #b45309; margin-top: 4px;">${data.summary.savingsRate >= 20 ? 'Excellent!' : 'Recommended: 20%'}</div>
        </div>
        </div>
        
			<div style="margin-top: 24px;">
				<h4 style="margin: 0 0 12px 0; font-size: 16px; color: #0f172a;">Recommendations</h4>
				<ul style="margin: 0; padding-left: 20px; color: #475569;">
					${data.recommendations.points.map(point => `<li style="margin-bottom: 8px; line-height: 1.6;">${point}</li>`).join('')}
				</ul>
        </div>
        
			<div style="margin-top: 24px; padding: 16px; background: #f1f5f9; border-radius: 12px;">
				<h4 style="margin: 0 0 12px 0; font-size: 16px; color: #0f172a;">Assumptions (Singapore-Specific)</h4>
				<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; font-size: 14px; color: #64748b;">
					<div><strong style="color: #0f172a;">Income Growth:</strong> ${data.parameters.incomeGrowth}% annually</div>
					<div><strong style="color: #0f172a;">General Inflation:</strong> ${data.parameters.generalInflation}% annually</div>
					<div><strong style="color: #0f172a;">Housing Inflation:</strong> ${data.parameters.housingInflation}% annually</div>
					<div><strong style="color: #0f172a;">Medical Inflation:</strong> ${data.parameters.medicalInflation}% annually</div>
					<div><strong style="color: #0f172a;">Investment Return:</strong> ${data.parameters.investmentReturn}% (${data.parameters.riskTolerance})</div>
					<div><strong style="color: #0f172a;">CPF Return:</strong> ${data.parameters.cpfReturn}% (OA rate)</div>
                        </div>
				<div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b; font-style: italic;">
					💡 Expenses broken down: 40% housing (${data.parameters.housingInflation}%), 30% daily (${data.parameters.generalInflation}%), 15% medical (${data.parameters.medicalInflation}%), 15% others
				</div>
            </div>
        </div>
    `;
    
	// Add period selector event listeners
	document.querySelectorAll('.period-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
			btn.classList.add('active');
			const period = parseInt(btn.dataset.period);
			currentPeriod = period;
			renderCharts(data, period);
		});
	});
	
	// Render initial charts
	renderCharts(data, currentPeriod);
}

function renderCharts(data, years) {
	// Get data for selected period
	let projections = data.projections.years_50;
	if (years === 10) projections = data.projections.years_10;
	else if (years === 20) projections = data.projections.years_20;
	else if (years === 30) projections = data.projections.years_30;
	else if (years === 40) projections = data.projections.years_40;
	
	const labels = projections.map(p => `Year ${p.year}`);
	
	// Destroy existing charts
	if (cumulativeChart) cumulativeChart.destroy();
	if (incomeChart) incomeChart.destroy();
	if (expensesChart) expensesChart.destroy();
	if (investmentChart) investmentChart.destroy();
	
	// Common chart options
	const commonOptions = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: {
				position: 'top',
				labels: {
					usePointStyle: true,
					padding: 12,
					font: { size: 11 }
				}
			},
			tooltip: {
				mode: 'index',
				intersect: false,
				backgroundColor: 'rgba(255, 255, 255, 0.95)',
				titleColor: '#0f172a',
				bodyColor: '#475569',
				borderColor: '#e2e8f0',
				borderWidth: 1,
				padding: 10,
				displayColors: true,
				callbacks: {
					label: function(context) {
						let label = context.dataset.label || '';
						if (label) label += ': ';
						if (context.parsed.y !== null) {
							label += '$' + context.parsed.y.toLocaleString();
						}
						return label;
					}
				}
			}
		},
		scales: {
			y: {
				beginAtZero: true,
				grid: { color: '#f1f5f9' },
				ticks: {
					callback: function(value) {
						if (value >= 1000000) return '$' + (value / 1000000).toFixed(1) + 'M';
						if (value >= 1000) return '$' + (value / 1000).toFixed(0) + 'K';
						return '$' + value;
					},
					color: '#64748b',
					font: { size: 10 }
				}
			},
			x: {
				grid: { display: false },
				ticks: {
					maxRotation: 45,
					minRotation: 0,
					color: '#64748b',
					font: { size: 10 }
				}
			}
		}
	};
	
	// 1. Cumulative Overview Chart
	const ctxCumulative = document.getElementById('cumulativeChart');
	if (ctxCumulative) {
		cumulativeChart = new Chart(ctxCumulative, {
        type: 'line',
        data: {
				labels: labels,
            datasets: [
                {
						label: 'Total Net Worth',
						data: projections.map(p => p.netWorth),
						borderColor: '#3b82f6',
						backgroundColor: 'rgba(59, 130, 246, 0.1)',
						fill: true,
						tension: 0.4,
						borderWidth: 3,
						pointRadius: 0,
						pointHoverRadius: 6
					},
					{
						label: 'CPF Balance',
						data: projections.map(p => p.cpfBalance),
						borderColor: '#10b981',
						backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    fill: false,
                    tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 6
					},
					{
						label: 'Liquid Assets',
						data: projections.map(p => p.liquidAssets),
						borderColor: '#8b5cf6',
						backgroundColor: 'rgba(139, 92, 246, 0.08)',
                    fill: false,
                    tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 6
                }
            ]
        },
        options: {
				...commonOptions,
            plugins: {
					...commonOptions.plugins,
                title: {
                    display: true,
						text: `📊 Cumulative Wealth Overview - ${years} Years`,
						font: { size: 16, weight: 'bold' },
						color: '#0f172a',
						padding: { top: 10, bottom: 20 }
					},
					subtitle: {
                        display: true,
						text: 'Net Worth = CPF Balance + Liquid Assets (Investments & Savings)',
						font: { size: 12 },
						color: '#64748b',
						padding: { bottom: 10 }
					}
            }
        }
    });
}

	// 2. Income Chart
	const ctxIncome = document.getElementById('incomeChart');
	if (ctxIncome) {
		incomeChart = new Chart(ctxIncome, {
			type: 'line',
			data: {
				labels: labels,
				datasets: [
					{
						label: 'Gross Income',
						data: projections.map(p => p.income),
						borderColor: '#10b981',
						backgroundColor: 'rgba(16, 185, 129, 0.2)',
						fill: true,
						tension: 0.4,
						borderWidth: 2.5,
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: 'CPF Contribution',
						data: projections.map(p => p.cpfContribution),
						borderColor: '#f59e0b',
						backgroundColor: 'rgba(245, 158, 11, 0.1)',
						fill: false,
						tension: 0.4,
						borderWidth: 2,
						borderDash: [5, 5],
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: 'Net Cash Flow',
						data: projections.map(p => Math.max(0, p.netCashFlow)),
						borderColor: '#3b82f6',
						backgroundColor: 'rgba(59, 130, 246, 0.1)',
						fill: false,
						tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 5
					}
				]
			},
			options: {
				...commonOptions,
				plugins: {
					...commonOptions.plugins,
                    title: {
                        display: true,
						text: '💰 Income & Cash Flow',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a',
						padding: { bottom: 10 }
					},
					subtitle: {
						display: true,
						text: 'Growing at 3% annually (SG wage growth)',
						font: { size: 11 },
						color: '#64748b'
					}
            }
        }
    });
}

	// 3. Expenses Chart (Pure expenses - NO investments)
	const ctxExpenses = document.getElementById('expensesChart');
	if (ctxExpenses) {
		expensesChart = new Chart(ctxExpenses, {
			type: 'bar',
        data: {
				labels: labels.filter((_, i) => i % Math.max(1, Math.floor(years / 10)) === 0),
            datasets: [
                {
						label: 'Housing (40%)',
						data: projections.filter((_, i) => i % Math.max(1, Math.floor(years / 10)) === 0).map(p => p.housingExpenses),
						backgroundColor: 'rgba(239, 68, 68, 0.7)',
						borderColor: '#ef4444',
						borderWidth: 1
					},
					{
						label: 'Daily Living (30%)',
						data: projections.filter((_, i) => i % Math.max(1, Math.floor(years / 10)) === 0).map(p => p.dailyExpenses),
						backgroundColor: 'rgba(245, 158, 11, 0.7)',
						borderColor: '#f59e0b',
						borderWidth: 1
					},
					{
						label: 'Medical (15%)',
						data: projections.filter((_, i) => i % Math.max(1, Math.floor(years / 10)) === 0).map(p => p.medicalExpenses),
						backgroundColor: 'rgba(236, 72, 153, 0.7)',
						borderColor: '#ec4899',
						borderWidth: 1
					},
					{
						label: 'Others (15%)',
						data: projections.filter((_, i) => i % Math.max(1, Math.floor(years / 10)) === 0).map(p => p.otherExpenses),
						backgroundColor: 'rgba(139, 92, 246, 0.7)',
						borderColor: '#8b5cf6',
						borderWidth: 1
                }
            ]
        },
        options: {
				...commonOptions,
            plugins: {
					...commonOptions.plugins,
                title: {
                    display: true,
						text: '💸 Annual Expenses Breakdown',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a',
						padding: { bottom: 10 }
					},
					subtitle: {
						display: true,
						text: 'Housing 2% | Daily 2.5% | Medical 4.5% | Others 2.5%',
						font: { size: 10 },
						color: '#64748b'
                }
            },
            scales: {
					...commonOptions.scales,
					x: {
						stacked: true,
						grid: { display: false },
						ticks: {
							color: '#64748b',
							font: { size: 10 }
						}
					},
					y: {
						stacked: true,
                    beginAtZero: true,
						grid: { color: '#f1f5f9' },
                    ticks: {
                        callback: function(value) {
								if (value >= 1000000) return '$' + (value / 1000000).toFixed(1) + 'M';
								if (value >= 1000) return '$' + (value / 1000).toFixed(0) + 'K';
								return '$' + value;
							},
							color: '#64748b',
							font: { size: 10 }
                    }
                }
            }
        }
    });
}

	// 4. Investment Growth Chart (Shows compound returns)
	const ctxInvestment = document.getElementById('investmentChart');
	if (ctxInvestment) {
		investmentChart = new Chart(ctxInvestment, {
        type: 'line',
        data: {
				labels: labels,
            datasets: [
                {
						label: 'Portfolio Value',
						data: projections.map(p => p.investmentPortfolio),
						borderColor: '#8b5cf6',
						backgroundColor: 'rgba(139, 92, 246, 0.2)',
                    fill: true,
						tension: 0.4,
						borderWidth: 3,
						pointRadius: 0,
						pointHoverRadius: 6
					},
					{
						label: 'Total Contributions',
						data: projections.map(p => p.totalInvested),
						borderColor: '#3b82f6',
						backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: false,
						tension: 0.4,
						borderWidth: 2,
						borderDash: [5, 5],
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: 'Investment Gains',
						data: projections.map(p => p.investmentGains),
						borderColor: '#10b981',
						backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: false,
						tension: 0.4,
						borderWidth: 2,
						borderDash: [3, 3],
						pointRadius: 0,
						pointHoverRadius: 5
                }
            ]
        },
        options: {
				...commonOptions,
            plugins: {
					...commonOptions.plugins,
                title: {
                    display: true,
						text: '📈 Investment Portfolio Growth',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a',
						padding: { bottom: 10 }
					},
					subtitle: {
						display: true,
						text: 'Portfolio = Contributions + Gains | Returns: Conservative 4% | Balanced 5% | Aggressive 7%',
						font: { size: 10 },
						color: '#64748b'
                }
            }
        }
    });
}
}

let scenarioIncomeChart = null;
let scenarioExpensesChart = null;
let scenarioSavingsChart = null;
let selectedScenario = null;

async function loadScenarios() {
	const container = document.getElementById('scenarios-content');
	
	// Show loading
	container.innerHTML = `
		<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px 20px;">
			<div style="width: 48px; height: 48px; border: 4px solid #e2e8f0; border-top-color: #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 16px;"></div>
			<div style="color: #64748b; font-size: 16px; font-weight: 500;">Loading scenarios...</div>
        </div>
    `;
	
	try {
		const response = await fetch(`/api/scenarios?sessionId=${sessionId}`);
		const data = await response.json();
		
		if (response.ok) {
			renderScenarios(data);
		} else {
			container.innerHTML = '<p style="text-align: center; color: #64748b; padding: 40px;">Unable to load scenarios. Please complete your profile first.</p>';
		}
	} catch (error) {
		console.error('Error loading scenarios:', error);
		container.innerHTML = '<p style="text-align: center; color: #ef4444; padding: 40px;">Error loading scenarios.</p>';
	}
}

function renderScenarios(data) {
    const container = document.getElementById('scenarios-content');
    
    container.innerHTML = `
		<div style="background: linear-gradient(135deg, #fef3c7, #fde68a); border: 1px solid #f59e0b; border-radius: 12px; padding: 16px; margin-bottom: 24px; display: flex; align-items: center; gap: 12px;">
			<div style="font-size: 24px;">🎯</div>
			<div style="flex: 1;">
				<div style="font-weight: 600; color: #92400e; margin-bottom: 4px;">What-If Scenarios</div>
				<div style="font-size: 14px; color: #b45309;">Test different life events and see how they impact your financial future</div>
        </div>
		</div>
		
		<!-- Scenario Buttons -->
		<div class="scenario-selector" style="margin-bottom: 32px;">
            ${data.scenarios.map(scenario => `
				<button class="scenario-btn ${scenario.id === 'baseline' ? 'active' : ''}" data-scenario="${scenario.id}">
					<div style="font-size: 24px; margin-bottom: 4px;">${scenario.icon}</div>
					<div style="font-weight: 600; font-size: 14px;">${scenario.name}</div>
                </button>
            `).join('')}
        </div>
		
		<!-- Scenario Details -->
		<div id="scenario-details" style="margin-bottom: 24px;"></div>
		
		<!-- Three Key Comparison Charts -->
		<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 24px; margin-bottom: 24px;">
			<!-- Income Chart -->
			<div class="chart-container" style="height: 400px;">
				<canvas id="scenarioIncomeChart"></canvas>
        </div>
			<!-- Expenses Chart -->
			<div class="chart-container" style="height: 400px;">
				<canvas id="scenarioExpensesChart"></canvas>
			</div>
			<!-- Savings/Investments Chart -->
			<div class="chart-container" style="height: 400px;">
				<canvas id="scenarioSavingsChart"></canvas>
			</div>
		</div>
		
		<!-- Impact Summary -->
		<div id="scenario-impact"></div>
		
		<!-- Insurance Recommendations Section -->
		<div id="insurance-section" style="margin-top: 32px;"></div>
	`;
	
	// Add scenario button listeners
	document.querySelectorAll('.scenario-btn').forEach(btn => {
        btn.addEventListener('click', () => {
			document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
			const scenarioId = btn.dataset.scenario;
			const scenario = data.scenarios.find(s => s.id === scenarioId);
			selectedScenario = scenario;
			renderScenarioComparison(scenario, data.baseline);
        });
    });
    
    // Load baseline by default
	const baselineScenario = data.scenarios.find(s => s.id === 'baseline');
	if (baselineScenario) {
		selectedScenario = baselineScenario;
		renderScenarioComparison(baselineScenario, data.baseline);
	}
}

function renderScenarioComparison(scenario, baseline) {
	// Update scenario details
	const detailsEl = document.getElementById('scenario-details');
	if (detailsEl) {
		const typeColors = {
			positive: { bg: '#d1fae5', border: '#10b981', text: '#065f46' },
			neutral: { bg: '#e0e7ff', border: '#6366f1', text: '#3730a3' },
			moderate: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' },
			negative: { bg: '#fee2e2', border: '#ef4444', text: '#991b1b' }
		};
		const colors = typeColors[scenario.type] || typeColors.neutral;
		
		detailsEl.innerHTML = `
			<div style="background: ${colors.bg}; border: 1px solid ${colors.border}; border-radius: 12px; padding: 20px;">
				<div style="display: flex; align-items: start; gap: 16px; margin-bottom: 16px;">
					<div style="font-size: 40px;">${scenario.icon}</div>
					<div style="flex: 1;">
						<h3 style="margin: 0 0 8px 0; color: ${colors.text}; font-size: 20px;">${scenario.name}</h3>
						<p style="margin: 0; color: ${colors.text}; opacity: 0.9; line-height: 1.6;">${scenario.description}</p>
					</div>
				</div>
    
				<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid ${colors.border};">
					${Object.entries(scenario.changes).map(([key, value]) => `
						<div style="text-align: center;">
							<div style="font-size: 11px; text-transform: uppercase; color: ${colors.text}; opacity: 0.7; margin-bottom: 4px;">${key}</div>
							<div style="font-size: 16px; font-weight: 700; color: ${colors.text};">${value}</div>
						</div>
					`).join('')}
				</div>
			</div>
		`;
	}
	
	// Destroy existing charts
	if (scenarioIncomeChart) scenarioIncomeChart.destroy();
	if (scenarioExpensesChart) scenarioExpensesChart.destroy();
	if (scenarioSavingsChart) scenarioSavingsChart.destroy();
	
	const baselineData = baseline.projections.years_50;
	const scenarioData = scenario.analysis.projections.years_50;
	const labels = baselineData.map(p => `Year ${p.year}`);
	
	// Common chart options for comparison charts
	const comparisonOptions = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: {
				position: 'top',
				labels: {
					usePointStyle: true,
					padding: 10,
					font: { size: 11 }
				}
			},
			tooltip: {
				mode: 'index',
				intersect: false,
				backgroundColor: 'rgba(255, 255, 255, 0.95)',
				titleColor: '#0f172a',
				bodyColor: '#475569',
				borderColor: '#e2e8f0',
				borderWidth: 1,
				padding: 10,
				displayColors: true,
				callbacks: {
					label: function(context) {
						let label = context.dataset.label || '';
						if (label) label += ': ';
						if (context.parsed.y !== null) {
							label += '$' + context.parsed.y.toLocaleString();
						}
						return label;
					},
					afterBody: function(context) {
						if (context.length === 2) {
							const diff = context[1].parsed.y - context[0].parsed.y;
							const pct = ((diff / context[0].parsed.y) * 100).toFixed(1);
							return [``, `Difference: ${diff >= 0 ? '+' : ''}$${diff.toLocaleString()} (${diff >= 0 ? '+' : ''}${pct}%)`];
						}
						return '';
					}
				}
			}
		},
		scales: {
			y: {
				beginAtZero: true,
				grid: { color: '#f1f5f9' },
				ticks: {
					callback: function(value) {
						if (value >= 1000000) return '$' + (value / 1000000).toFixed(1) + 'M';
						if (value >= 1000) return '$' + (value / 1000).toFixed(0) + 'K';
						return '$' + value;
					},
					color: '#64748b',
					font: { size: 10 }
				}
			},
			x: {
				grid: { display: false },
				ticks: {
					maxRotation: 45,
					minRotation: 0,
					color: '#64748b',
					font: { size: 9 }
				}
			}
		}
	};
	
	// 1. Income Comparison Chart
	const ctxIncome = document.getElementById('scenarioIncomeChart');
	if (ctxIncome) {
		scenarioIncomeChart = new Chart(ctxIncome, {
        type: 'line',
        data: {
				labels: labels,
            datasets: [
                {
						label: 'Baseline Income',
						data: baselineData.map(p => p.income),
						borderColor: '#6366f1',
						backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: false,
						tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: `${scenario.name} Income`,
						data: scenarioData.map(p => p.income),
						borderColor: scenario.type === 'positive' ? '#10b981' : scenario.type === 'critical' ? '#ef4444' : '#f59e0b',
						backgroundColor: scenario.type === 'positive' ? 'rgba(16, 185, 129, 0.15)' : scenario.type === 'critical' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
						fill: true,
						tension: 0.4,
						borderWidth: 2.5,
						pointRadius: 0,
						pointHoverRadius: 5
                }
            ]
        },
        options: {
				...comparisonOptions,
            plugins: {
					...comparisonOptions.plugins,
                title: {
                    display: true,
						text: '💰 Income Comparison',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a'
					}
				}
			}
		});
	}
	
	// 2. Expenses Comparison Chart
	const ctxExpenses = document.getElementById('scenarioExpensesChart');
	if (ctxExpenses) {
		scenarioExpensesChart = new Chart(ctxExpenses, {
			type: 'line',
			data: {
				labels: labels,
				datasets: [
					{
						label: 'Baseline Expenses',
						data: baselineData.map(p => p.expenses),
						borderColor: '#6366f1',
						backgroundColor: 'rgba(99, 102, 241, 0.1)',
						fill: false,
						tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: `${scenario.name} Expenses`,
						data: scenarioData.map(p => p.expenses),
						borderColor: scenario.type === 'positive' ? '#10b981' : scenario.type === 'critical' ? '#ef4444' : '#f59e0b',
						backgroundColor: scenario.type === 'positive' ? 'rgba(16, 185, 129, 0.15)' : scenario.type === 'critical' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
						fill: true,
						tension: 0.4,
						borderWidth: 2.5,
						pointRadius: 0,
						pointHoverRadius: 5
					}
				]
			},
			options: {
				...comparisonOptions,
				plugins: {
					...comparisonOptions.plugins,
					title: {
						display: true,
						text: '💸 Expenses Comparison',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a'
					}
				}
			}
		});
	}
	
	// 3. Savings/Investments Comparison Chart
	const ctxSavings = document.getElementById('scenarioSavingsChart');
	if (ctxSavings) {
		scenarioSavingsChart = new Chart(ctxSavings, {
			type: 'line',
			data: {
				labels: labels,
				datasets: [
					{
						label: 'Baseline Portfolio',
						data: baselineData.map(p => p.investmentPortfolio),
						borderColor: '#6366f1',
						backgroundColor: 'rgba(99, 102, 241, 0.1)',
						fill: false,
						tension: 0.4,
						borderWidth: 2,
						pointRadius: 0,
						pointHoverRadius: 5
					},
					{
						label: `${scenario.name} Portfolio`,
						data: scenarioData.map(p => p.investmentPortfolio),
						borderColor: scenario.type === 'positive' ? '#10b981' : scenario.type === 'critical' ? '#ef4444' : '#f59e0b',
						backgroundColor: scenario.type === 'positive' ? 'rgba(16, 185, 129, 0.15)' : scenario.type === 'critical' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
						fill: true,
						tension: 0.4,
						borderWidth: 2.5,
						pointRadius: 0,
						pointHoverRadius: 5
					}
				]
			},
			options: {
				...comparisonOptions,
				plugins: {
					...comparisonOptions.plugins,
					title: {
						display: true,
						text: '📈 Savings/Investments Comparison',
						font: { size: 14, weight: 'bold' },
						color: '#0f172a'
					},
					subtitle: {
						display: true,
						text: 'Shows impact on investment portfolio growth',
						font: { size: 11 },
						color: '#64748b'
					}
            }
        }
    });
}

	// Render insurance recommendation section
	renderInsuranceSection(scenario);
	
	// Update impact summary
	const impactEl = document.getElementById('scenario-impact');
	if (impactEl) {
		const impactColor = scenario.impact_20yr >= 0 ? '#10b981' : '#ef4444';
		const impactBg = scenario.impact_20yr >= 0 ? '#d1fae5' : '#fee2e2';
		
		impactEl.innerHTML = `
			<div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
				<h4 style="margin: 0 0 16px 0; font-size: 18px; color: #0f172a;">Financial Impact Analysis</h4>
    
				<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px;">
					<!-- 10 Year Impact -->
					<div style="background: ${impactBg}; border: 1px solid ${impactColor}; border-radius: 10px; padding: 16px; text-align: center;">
						<div style="font-size: 12px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">10-Year Impact</div>
						<div style="font-size: 28px; font-weight: 700; color: ${impactColor};">
							${scenario.impact_10yr >= 0 ? '+' : ''}$${Math.round(scenario.impact_10yr / 1000)}K
                </div>
						<div style="font-size: 12px; color: #64748b; margin-top: 4px;">
							${scenario.impact_10yr >= 0 ? 'Better' : 'Worse'} than baseline
                </div>
					</div>
					
					<!-- 20 Year Impact -->
					<div style="background: ${impactBg}; border: 1px solid ${impactColor}; border-radius: 10px; padding: 16px; text-align: center;">
						<div style="font-size: 12px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">20-Year Impact</div>
						<div style="font-size: 28px; font-weight: 700; color: ${impactColor};">
							${scenario.impact_20yr >= 0 ? '+' : ''}$${Math.round(scenario.impact_20yr / 1000)}K
						</div>
						<div style="font-size: 12px; color: #64748b; margin-top: 4px;">
							${scenario.impact_20yr >= 0 ? 'Better' : 'Worse'} than baseline
						</div>
					</div>
					
					<!-- 50 Year Impact -->
					<div style="background: ${impactBg}; border: 1px solid ${impactColor}; border-radius: 10px; padding: 16px; text-align: center;">
						<div style="font-size: 12px; color: #64748b; margin-bottom: 8px; text-transform: uppercase; font-weight: 600;">50-Year Impact</div>
						<div style="font-size: 28px; font-weight: 700; color: ${impactColor};">
							${scenario.impact_50yr >= 0 ? '+' : ''}$${(scenario.impact_50yr / 1000000).toFixed(1)}M
						</div>
						<div style="font-size: 12px; color: #64748b; margin-top: 4px;">
							${scenario.impact_50yr >= 0 ? 'Better' : 'Worse'} than baseline
						</div>
					</div>
				</div>
				
				<!-- Explanation -->
				<div style="margin-top: 20px; padding: 16px; background: #f8fafc; border-radius: 10px;">
					<h5 style="margin: 0 0 8px 0; font-size: 14px; color: #0f172a;">What This Means:</h5>
					<p style="margin: 0; color: #475569; font-size: 14px; line-height: 1.6;">
						${getScenarioExplanation(scenario, baseline)}
					</p>
            </div>
        </div>
    `;
	}
}

function renderInsuranceSection(scenario) {
	const insuranceEl = document.getElementById('insurance-section');
	if (!insuranceEl) return;
	
	insuranceEl.innerHTML = `
		<div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
			<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px;">
				<div>
					<h4 style="margin: 0 0 8px 0; font-size: 18px; color: #0f172a;">🛡️ Life Insurance Coverage Needed</h4>
					<p style="margin: 0; font-size: 14px; color: #64748b;">Based on <strong>${scenario.name}</strong> scenario</p>
				</div>
			</div>
			
			<!-- Coverage Period Selector -->
			<div style="margin-bottom: 20px;">
				<label style="display: block; margin-bottom: 8px; font-size: 14px; font-weight: 600; color: #0f172a;">
					Coverage Period (Years):
				</label>
				<div style="display: flex; gap: 12px; flex-wrap: wrap;">
					<button class="coverage-year-btn" data-years="10">10 Years</button>
					<button class="coverage-year-btn active" data-years="20">20 Years</button>
					<button class="coverage-year-btn" data-years="25">25 Years</button>
					<button class="coverage-year-btn" data-years="30">30 Years</button>
					<button class="coverage-year-btn" data-years="40">40 Years</button>
				</div>
        </div>
        
			<!-- Calculate Button -->
			<button id="calculateInsuranceBtn" style="
				background: linear-gradient(135deg, #3b82f6, #60a5fa);
				color: white;
				border: none;
				padding: 12px 24px;
				border-radius: 10px;
				font-weight: 600;
				cursor: pointer;
				font-size: 14px;
				box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
				transition: all 0.2s ease;
				width: 100%;
			">
				📊 Calculate Insurance Needs for ${scenario.name}
			</button>
			
			<!-- Results Container -->
			<div id="insurance-results" style="margin-top: 24px;"></div>
                </div>
	`;
	
	// Add coverage year button listeners
	document.querySelectorAll('.coverage-year-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			document.querySelectorAll('.coverage-year-btn').forEach(b => b.classList.remove('active'));
			btn.classList.add('active');
		});
	});
	
	// Add calculate button listener
	document.getElementById('calculateInsuranceBtn').addEventListener('click', () => {
		const selectedYears = parseInt(document.querySelector('.coverage-year-btn.active').dataset.years);
		loadInsuranceRecommendations(scenario.id, selectedYears);
	});
}

async function loadInsuranceRecommendations(scenarioId, years) {
	const resultsEl = document.getElementById('insurance-results');
	if (!resultsEl) return;
	
	resultsEl.innerHTML = `
		<div style="text-align: center; padding: 20px; color: #64748b;">
			<div style="width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #3b82f6; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 12px;"></div>
			Calculating coverage needs...
                </div>
	`;
	
	try {
		const response = await fetch('/api/insurance-recommendation', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ sessionId, scenario: scenarioId, years })
		});
		
		const data = await response.json();
		
		if (response.ok) {
			renderInsuranceRecommendations(data);
		} else {
			resultsEl.innerHTML = '<p style="text-align: center; color: #ef4444; padding: 20px;">Unable to load recommendations</p>';
		}
	} catch (error) {
		console.error('Error loading insurance:', error);
		resultsEl.innerHTML = '<p style="text-align: center; color: #ef4444; padding: 20px;">Error loading recommendations</p>';
	}
}

function renderInsuranceRecommendations(data) {
	const resultsEl = document.getElementById('insurance-results');
	if (!resultsEl) return;
	
	const { coverage, products, summary } = data;
	
	resultsEl.innerHTML = `
		<!-- Coverage Summary -->
		<div style="background: linear-gradient(135deg, #eff6ff, #dbeafe); border: 1px solid #3b82f6; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
			<h5 style="margin: 0 0 16px 0; font-size: 16px; color: #1e40af;">📋 Recommended Coverage</h5>
			<div style="font-size: 32px; font-weight: 700; color: #1e40af; margin-bottom: 16px;">
				$${coverage.totalCoverage.toLocaleString()}
                </div>
			<div style="font-size: 13px; color: #1d4ed8;">For ${coverage.years} years of protection</div>
			
			<!-- Coverage Breakdown -->
			<div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #3b82f6;">
				<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; font-size: 13px;">
					<div>
						<div style="color: #64748b; margin-bottom: 4px;">Income Replacement</div>
						<div style="font-weight: 600; color: #1e40af;">$${coverage.breakdown.incomeReplacement.toLocaleString()}</div>
					</div>
					<div>
						<div style="color: #64748b; margin-bottom: 4px;">Education Fund</div>
						<div style="font-weight: 600; color: #1e40af;">$${coverage.breakdown.educationFund.toLocaleString()}</div>
					</div>
					<div>
						<div style="color: #64748b; margin-bottom: 4px;">Mortgage Debt</div>
						<div style="font-weight: 600; color: #1e40af;">$${coverage.breakdown.outstandingMortgage.toLocaleString()}</div>
					</div>
					<div>
						<div style="color: #64748b; margin-bottom: 4px;">Emergency Buffer</div>
						<div style="font-weight: 600; color: #1e40af;">$${coverage.breakdown.emergencyBuffer.toLocaleString()}</div>
					</div>
					${coverage.breakdown.scenarioBuffer > 0 ? `
						<div>
							<div style="color: #64748b; margin-bottom: 4px;">Scenario Buffer</div>
							<div style="font-weight: 600; color: #1e40af;">$${coverage.breakdown.scenarioBuffer.toLocaleString()}</div>
						</div>
					` : ''}
					<div>
						<div style="color: #64748b; margin-bottom: 4px;">Less: Current Savings</div>
						<div style="font-weight: 600; color: #ef4444;">-$${coverage.breakdown.currentSavings.toLocaleString()}</div>
					</div>
				</div>
            </div>
        </div>
        
		<!-- Product Recommendations -->
		<div>
			<h5 style="margin: 0 0 16px 0; font-size: 16px; color: #0f172a;">💼 Recommended Term Life Insurance Plans</h5>
			<div style="display: grid; gap: 16px;">
				${products.map((product, index) => `
					<div style="
						background: ${index === 0 ? 'linear-gradient(135deg, #d1fae5, #a7f3d0)' : 'white'}; 
						border: 2px solid ${index === 0 ? '#10b981' : '#e2e8f0'}; 
						border-radius: 12px; 
						padding: 20px;
						position: relative;
					">
						${index === 0 ? `
							<div style="position: absolute; top: -10px; right: 20px; background: #10b981; color: white; padding: 4px 12px; border-radius: 6px; font-size: 11px; font-weight: 700;">
								BEST VALUE
                                </div>
						` : ''}
						<div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
							<div>
								<h6 style="margin: 0 0 4px 0; font-size: 16px; color: #0f172a; font-weight: 700;">${product.name}</h6>
								<div style="font-size: 12px; color: #64748b; font-weight: 600;">${product.provider}</div>
                                    </div>
							<div style="text-align: right;">
								<div style="font-size: 24px; font-weight: 700; color: #3b82f6;">$${product.monthly_premium}</div>
								<div style="font-size: 11px; color: #64748b;">/month</div>
                                    </div>
                                    </div>
						
						<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 12px; padding: 12px; background: rgba(255,255,255,0.6); border-radius: 8px;">
							<div>
								<div style="font-size: 11px; color: #64748b;">Coverage</div>
								<div style="font-size: 14px; font-weight: 600; color: #0f172a;">$${(product.recommended_coverage / 1000000).toFixed(1)}M</div>
                                    </div>
							<div>
								<div style="font-size: 11px; color: #64748b;">Annual Premium</div>
								<div style="font-size: 14px; font-weight: 600; color: #0f172a;">$${product.annual_premium.toLocaleString()}</div>
                                </div>
							<div>
								<div style="font-size: 11px; color: #64748b;">Cost per $100K</div>
								<div style="font-size: 14px; font-weight: 600; color: #0f172a;">$${product.cost_per_100k}</div>
                            </div>
							<div>
								<div style="font-size: 11px; color: #64748b;">Renewable Until</div>
								<div style="font-size: 14px; font-weight: 600; color: #0f172a;">${product.renewable ? `Age ${product.renewable_age}` : 'Non-renewable'}</div>
							</div>
						</div>
						
						<div style="margin-bottom: 12px;">
							<div style="font-size: 12px; font-weight: 600; color: #0f172a; margin-bottom: 6px;">Features:</div>
							<div style="display: flex; flex-wrap: wrap; gap: 6px;">
								${product.features.map(feature => `
									<span style="background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 500;">
										✓ ${feature}
									</span>
                        `).join('')}
                    </div>
						</div>
						
						${product.suitability ? `
							<div style="font-size: 12px; color: #64748b; font-style: italic; padding-top: 12px; border-top: 1px solid #e2e8f0;">
								${product.suitability}
							</div>
						` : ''}
                </div>
            `).join('')}
			</div>
        </div>
    `;
}

function getScenarioExplanation(scenario, baseline) {
	const baselineNW20 = baseline.summary.projectedNetWorth_20;
	const scenarioNW20 = scenario.analysis.summary.projectedNetWorth_20;
	const diff = scenarioNW20 - baselineNW20;
	const pctChange = ((diff / baselineNW20) * 100).toFixed(1);
	
	if (scenario.id === 'baseline') {
		return `This is your current financial plan. The three charts above show how your <strong>income grows</strong> (3% annually), <strong>expenses increase</strong> (category-specific inflation), and <strong>investments compound</strong> over time with your current settings.`;
	}
	
	if (scenario.id === 'career_growth') {
		return `<strong>Income boost:</strong> With a 30% raise, you earn significantly more each year. <strong>Lifestyle inflation:</strong> Expenses rise 15% but remain controlled. <strong>Investment power:</strong> 60% higher contributions compound to ${diff >= 0 ? '+' : ''}$${Math.round(diff / 1000)}K extra wealth in 20 years. The charts clearly show how income growth drives portfolio gains.`;
	}
	
	if (scenario.id === 'job_loss') {
		return `<strong>Income stops completely</strong> during unemployment. <strong>Expenses remain constant</strong> - you still need housing, food, etc. <strong>Savings depletes rapidly</strong> as you have no investments and withdraw reserves monthly. This ${Math.abs(diff / 1000).toFixed(0)}K impact shows why a 6-12 month emergency fund is critical.`;
	}
	
	if (scenario.id === 'medical') {
		return `<strong>Income continues</strong> as you keep working. <strong>Expenses spike 50%</strong> with medical bills, ongoing treatment, and medications. <strong>Investments stop</strong> as available cash goes to healthcare. The $80K immediate expense plus higher ongoing costs result in ${Math.abs(diff / 1000).toFixed(0)}K less wealth over 20 years - highlighting the need for comprehensive health insurance.`;
	}
	
	if (scenario.id === 'new_dependent') {
		return `<strong>Income stays stable</strong> with your current job. <strong>Expenses jump 40%</strong> with childcare ($1,200-2,000/mo in Singapore), diapers, formula, and medical. <strong>Investments cut in half</strong> due to reduced discretionary income. The charts show how a new child impacts each area differently, with long-term ${Math.abs(diff / 1000).toFixed(0)}K impact on wealth accumulation.`;
	}
	
	if (scenario.id === 'aggressive_savings') {
		return `<strong>Income unchanged</strong> - same job. <strong>Expenses slashed 35%</strong> through minimalist living (smaller home, public transport, home cooking). <strong>Investments triple</strong> by redirecting expense savings. The charts demonstrate the power of frugality: ${diff >= 0 ? '+' : ''}$${Math.round(diff / 1000)}K extra in 20 years, accelerating to ${(scenario.impact_50yr / 1000000).toFixed(1)}M by year 50!`;
	}
	
	if (scenario.id === 'recession') {
		return `<strong>Income drops 20%</strong> from pay cuts. <strong>Expenses rise 15%</strong> due to inflation. <strong>Investments reduced 60%</strong> as available cash shrinks. Starting savings also drops 25% from portfolio losses. This triple-impact shows why economic downturns are severe: ${Math.abs(diff / 1000).toFixed(0)}K less wealth in 20 years from the combined effect on all three metrics.`;
	}
	
	return `This scenario shows a <strong>${pctChange}% change</strong> in projected wealth over 20 years.`;
}

// Auto-start on page load with user interaction for audio
window.addEventListener('DOMContentLoaded', async () => {
    wireControls();
    
    // Wire tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            switchTab(tabName);
        });
    });
    
	// Show welcome overlay for user to click
	showWelcomeOverlay();
});

function showWelcomeOverlay() {
	const overlay = document.createElement('div');
	overlay.style.cssText = `
		position: fixed;
		inset: 0;
		background: rgba(255, 255, 255, 0.98);
		backdrop-filter: blur(10px);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
		animation: fadeIn 0.3s ease;
	`;
	
	const card = document.createElement('div');
	card.style.cssText = `
		background: white;
		padding: 48px;
		border-radius: 24px;
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
		text-align: center;
		max-width: 480px;
		animation: slideUp 0.4s ease;
	`;
	
	card.innerHTML = `
		<div style="font-size: 64px; margin-bottom: 24px;">🎙️</div>
		<h2 style="margin: 0 0 12px 0; font-size: 28px; color: #0f172a;">Welcome to WealthWise</h2>
		<p style="margin: 0 0 32px 0; color: #64748b; font-size: 16px; line-height: 1.6;">
			Your AI financial advisor will guide you through building your complete financial profile with voice interaction.
		</p>
		<button id="startVoiceBtn" style="
			background: linear-gradient(135deg, #3b82f6, #60a5fa);
			color: white;
			border: none;
			padding: 16px 40px;
			border-radius: 12px;
			font-size: 16px;
			font-weight: 600;
			cursor: pointer;
			box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
			transition: all 0.2s ease;
		">
			🎤 Start Voice Session
		</button>
	`;
	
	const style = document.createElement('style');
	style.textContent = `
		@keyframes fadeIn {
			from { opacity: 0; }
			to { opacity: 1; }
		}
		@keyframes slideUp {
			from { opacity: 0; transform: translateY(30px); }
			to { opacity: 1; transform: translateY(0); }
		}
		#startVoiceBtn:hover {
			transform: translateY(-2px);
			box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
		}
	`;
	document.head.appendChild(style);
	
	overlay.appendChild(card);
	document.body.appendChild(overlay);
	
	document.getElementById('startVoiceBtn').addEventListener('click', async () => {
		overlay.style.animation = 'fadeOut 0.3s ease';
		overlay.style.opacity = '0';
		setTimeout(() => overlay.remove(), 300);
		
		const fadeOutStyle = document.createElement('style');
		fadeOutStyle.textContent = '@keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }';
		document.head.appendChild(fadeOutStyle);
		
		// Now start session with user interaction context
		try {
			await initSession();
		} catch (e) {
			console.error('Session start failed:', e);
			toast('❌ Failed to start session. Please refresh the page.');
			setTextIfPresent('status_badge', 'Error');
			setTextIfPresent('recIndicator', 'Error');
		}
	});
}
