import { supabase } from '../lib/supabase.js';
import { formatCurrency } from '../lib/utils.js';
import { drawLineChart } from '../lib/canvas-charts.js';

document.addEventListener('DOMContentLoaded', async () => {
    // Fetch stats via RPC
    const { data: stats } = await supabase.rpc('admin_dashboard_stats');
    if (stats) {
        document.getElementById('kpi-revenue').textContent = formatCurrency(stats.total_revenue);
        document.getElementById('kpi-orders').textContent = stats.total_orders;
        document.getElementById('kpi-customers').textContent = stats.total_customers;
        document.getElementById('kpi-vendors').textContent = stats.total_vendors;
    }

    // Recent orders
    const { data: orders } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5);
    const ordersBody = document.getElementById('recent-orders');
    if (orders && orders.length > 0) {
        ordersBody.innerHTML = orders.map(o => `
            <tr>
                <td>\${o.order_number}</td>
                <td>\${formatCurrency(o.total)}</td>
                <td><span class="badge badge-\${o.status === 'paid' ? 'success' : 'warning'}">\${o.status}</span></td>
            </tr>
        `).join('');
    } else {
        ordersBody.innerHTML = '<tr><td colspan="3">No orders yet</td></tr>';
    }

    // Chart
    const { data: chartData } = await supabase.rpc('admin_revenue_chart');
    if (chartData && chartData.length > 0) {
        const canvas = document.getElementById('revenue-chart');
        const labels = chartData.map(d => new Date(d.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}));
        const values = chartData.map(d => d.revenue);
        drawLineChart(canvas, labels, values);
    }
});
