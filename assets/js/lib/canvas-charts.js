export function drawLineChart(canvas, labels, data) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    
    // Set exact dimensions based on CSS
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    const width = rect.width;
    const height = rect.height;
    
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    
    const maxData = Math.max(...data, 1);
    const minData = 0;
    
    ctx.clearRect(0, 0, width, height);
    
    // Draw axes
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.strokeStyle = '#e5e7eb';
    ctx.stroke();
    
    // Draw data line
    ctx.beginPath();
    ctx.strokeStyle = '#0066cc';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    
    data.forEach((val, i) => {
        const x = padding + (i / (data.length - 1 || 1)) * chartWidth;
        const y = height - padding - (val / maxData) * chartHeight;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    // Fill under line
    ctx.lineTo(width - padding, height - padding);
    ctx.lineTo(padding, height - padding);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, 'rgba(0, 102, 204, 0.2)');
    gradient.addColorStop(1, 'rgba(0, 102, 204, 0)');
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Labels (Simple)
    ctx.fillStyle = '#4b5563';
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    
    // Only show max 5 labels to avoid crowding
    const step = Math.ceil(labels.length / 5);
    labels.forEach((label, i) => {
        if (i % step === 0 || i === labels.length - 1) {
            const x = padding + (i / (labels.length - 1 || 1)) * chartWidth;
            ctx.fillText(label, x, height - padding + 20);
        }
    });
}
