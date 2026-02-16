import React, { useState } from 'react';
import { Line } from 'react-chartjs-2';
import { CDBContainer } from 'cdbreact';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const Chart = () => {
  const [data] = useState({
    labels: ['Eating', 'Drinking', 'Sleeping', 'Designing', 'Coding', 'Cycling', 'Running'],
    datasets: [
      {
        label: 'My First dataset',
        backgroundColor: 'rgba(194, 116, 161, 0.5)',
        borderColor: 'rgb(194, 116, 161)',
        data: [65, 59, 90, 81, 56, 55, 40],
      },
      {
        label: 'My Second dataset',
        backgroundColor: 'rgba(71, 225, 167, 0.5)',
        borderColor: 'rgb(71, 225, 167)',
        data: [28, 48, 40, 19, 96, 27, 100],
      },
    ],
  });

  const handlePlaceOrder = () => {
    const orderData = {
      id: Date.now(),
      qty: 100,
      price: 500,
      isBuy: true
    };
    
    if (window.api?.sendOrder) {
      window.api.sendOrder(orderData);
    }
  };

  return (
    <CDBContainer>
      <div className="d-flex justify-content-between align-items-center mt-5">
        <h3>Line chart</h3>
        <button className="btn btn-primary" onClick={handlePlaceOrder}>
          Send Order
        </button>
      </div>
      <Line data={data} options={{ responsive: true }} />
    </CDBContainer>
  );
};

export default Chart;