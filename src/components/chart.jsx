import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import { CDBContainer, CDBBtn } from 'cdbreact';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const Chart = () => {
  const [showModal, setShowModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    qty: 100,
    price: 500,
    isBuy: true
  });

  const [data, setData] = useState({
    labels: [],
    datasets: [
      {
        label: 'Market Price',
        backgroundColor: 'rgba(71, 225, 167, 0.5)',
        borderColor: 'rgb(71, 225, 167)',
        data: [],
        fill: false,
        tension: 0.1
      },
    ],
  });

  useEffect(() => {
    if (window.api?.onMarketUpdate) {
      window.api.onMarketUpdate((price) => {
        setData(prevData => {
          const newLabels = [...prevData.labels, new Date().toLocaleTimeString()];
          const newData = [...prevData.datasets[0].data, price];

          // Keep only the last 20 data points
          if (newLabels.length > 20) {
            newLabels.shift();
            newData.shift();
          }

          return {
            ...prevData,
            labels: newLabels,
            datasets: [
              {
                ...prevData.datasets[0],
                data: newData
              }
            ]
          };
        });
      });
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setOrderForm(prev => ({
      ...prev,
      [name]: name === 'isBuy' ? value === 'true' : Number(value)
    }));
  };

  const submitOrder = () => {
    if (window.api?.sendOrder) {
      window.api.sendOrder(orderForm);
      setShowModal(false);
    }
  };

  const runStressTest = () => {
    const TOTAL_ORDERS = 1000000;
    const BATCH_SIZE = 10000;

    for (let i = 0; i < TOTAL_ORDERS; i += BATCH_SIZE) {
      const batchBuffer = new Uint8Array(BATCH_SIZE * 17);
      const view = new DataView(batchBuffer.buffer);

      for (let j = 0; j < BATCH_SIZE; j++) {
        const offset = j * 17;
        // Use BigInts and correct offsets
        view.setBigInt64(offset, BigInt(100), false);      
        view.setBigInt64(offset + 8, BigInt(500), false);  
        view.setUint8(offset + 16, i % 2 === 0 ? 1 : 0);   
      }

      window.api.sendOrder(batchBuffer);
    }
    console.log("Finished sending 1M orders.");
  };

  const runRealisticStressTest = () => {
    const TOTAL_ORDERS = 1000000;
    let sent = 0;
    let currentPrice = 500; // Start at midpoint

    const stream = () => {
      const batchSize = Math.floor(Math.random() * 500) + 10;
      const batchBuffer = new Uint8Array(batchSize * 17);
      const view = new DataView(batchBuffer.buffer);

      for (let j = 0; j < batchSize; j++) {
        const offset = j * 17;

        // Weird Distribution for Quantity:
        // Squaring a random 0-1 value biases it heavily towards 0 (small orders),
        // but multiplying by 1000 allows for rare large spikes.
        const qty = Math.floor(Math.pow(Math.random(), 3) * 1000) + 1;

        // Volatile Random Walk for Price:
        // Price moves by a small amount, but occasionally jumps (volatility clustering)
        const volatility = Math.random() > 0.95 ? 50 : 2; // Rare high volatility
        const change = (Math.random() - 0.5) * volatility;
        currentPrice = Math.max(1, Math.min(1000, currentPrice + change));

        view.setBigInt64(offset, BigInt(qty), false);
        view.setBigInt64(offset + 8, BigInt(Math.floor(currentPrice)), false);
        view.setUint8(offset + 16, Math.random() > 0.5 ? 1 : 0);
      }

      window.api.sendOrder(batchBuffer);
      sent += batchSize;

      if (sent < TOTAL_ORDERS) {
        // Wait a random "micro-pause" between 0 and 5ms
        setTimeout(stream, Math.random() * 5);
      }
    };

    stream();
  };

  return (
    <CDBContainer>
      <div className="d-flex justify-content-between align-items-center mt-5 mb-3">
        <h3>Market Overview</h3>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          New Order
        </button>
        <button className="btn btn-danger ms-2" onClick={runStressTest}>
          Run UI Stress Test
        </button>
        <button className="btn btn-danger ms-2" onClick={runRealisticStressTest}>
          Run UI Stress Test
        </button>
      </div>

      <Line data={data} options={{ responsive: true }} />

      {/* Manual Modal implementation to avoid CDBReact internal .split() error */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Place New Order</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Quantity</label>
                  <input 
                    type="number" 
                    className="form-control"
                    name="qty" 
                    value={orderForm.qty} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Price</label>
                  <input 
                    type="number" 
                    className="form-control"
                    name="price" 
                    value={orderForm.price} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Side</label>
                  <select 
                    className="form-select" 
                    name="isBuy" 
                    value={orderForm.isBuy} 
                    onChange={handleInputChange}
                  >
                    <option value="true">Buy</option>
                    <option value="false">Sell</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-success" onClick={submitOrder}>Send to Exchange</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </CDBContainer>
  );
};

export default Chart;