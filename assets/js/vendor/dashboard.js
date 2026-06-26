import { supabase, currentUser } from '../lib/supabase.js';
import { formatCurrency } from '../lib/utils.js';
import { drawLineChart } from '../lib/canvas-charts.js';

document.addEventListener('DOMContentLoaded', async () => {
    // Get vendor ID
    const { data: vendor } = await supabase.from('vendors').select('id, status').eq('profile_id', currentUser.id).single();
    if (!vendor) {
        document.querySelector('.admin-content').innerHTML = '<h2>Please complete your vendor profile to access the dashboard.</h2>';
        return;
    }

    const vBadge = document.getElementById('vendor-status');
    vBadge.textContent = vendor.status;
    vBadge.className = `badge badge-\${vendor.status === 'approved' ? 'success' : 'warning'}`;

    // Stats
    const { data: stats } = await supabase.rpc('vendor_dashboard_stats', { v_id: vendor.id });
    if (stats) {
        document.getElementById('v-kpi-revenue').textContent = formatCurrency(stats.total_revenue);
        document.getElementById('v-kpi-pending').textContent = formatCurrency(stats.pending_balance);
        document.getElementById('v-kpi-orders').textContent = stats.total_orders;
        document.getElementById('v-kpi-products').textContent = stats.active_products;
    }

    // Orders
    const { data: orders } = await supabase.from('vendor_orders').select('*').eq('vendor_id', vendor.id).order('created_at', { ascending: false }).limit(5);
    const ordersBody = document.getElementById('v-recent-orders');
    if (orders && orders.length > 0) {
        ordersBody.innerHTML = orders.map(o => `
            <tr>
                <td>\${o.id.split('-')[0]}</td>
                <td>\${formatCurrency(o.total)}</td>
                <td><span class="badge badge-\${o.status === 'delivered' ? 'success' : 'warning'}">\${o.status}</span></td>
            </tr>
        `).join('');
    } else {
        ordersBody.innerHTML = '<tr><td colspan="3">No orders yet</td></tr>';
    }

    // Chart
    const { data: chartData } = await supabase.rpc('vendor_revenue_chart', { v_id: vendor.id });
    if (chartData && chartData.length > 0) {
        const canvas = document.getElementById('vendor-revenue-chart');
        const labels = chartData.map(d => new Date(d.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}));
        const values = chartData.map(d => d.revenue);
        drawLineChart(canvas, labels, values);
    }
});
