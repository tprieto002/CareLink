import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const cardStyle = {
  width: "100%",
  height: 350,
  background: "#1e1e2f",
  borderRadius: "20px",
  padding: "20px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
};

const tooltipStyle = {
  backgroundColor: "#2a2a40",
  border: "none",
  borderRadius: "10px",
  color: "white",
  padding: "10px",
  fontSize: "14px",
};

export default function ParameterChart({ patientId, type, title, color }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch(`http://localhost:3000/users/${patientId}/measurements?type=${type}`)
      .then((res) => res.json())
      .then((data) => {
        const formatted = data.map((item) => {
          if (type === "bloodPressure") {
            return {
              systolic: item.systolic,
              diastolic: item.diastolic,
              time: new Date(item.measured_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
          } else {
            return {
              value: item.value,
              time: new Date(item.measured_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
          }
        });
        setData(formatted);
      });
  }, [patientId, type]);

  return (
    <div style={cardStyle}>
      <h3 style={{ color: "white", marginBottom: "20px" }}>{title}</h3>
      <ResponsiveContainer width="100%" height="80%">
        {type === "bloodPressure" ? (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2c2c3e" />
            <XAxis
              dataKey="time"
              stroke="#ccc"
              angle={-30}
              textAnchor="end"
              interval={Math.ceil(data.length / 6)}
            />
            <YAxis stroke="#ccc" domain={['dataMin - 5', 'dataMax + 5']} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [`${value}`, title]}
            />
            {/* Glow de línea */}
            <Line
              type="natural"
              dataKey="systolic"
              stroke={color}
              strokeWidth={6}
              strokeOpacity={0.1}
              dot={false}
              isAnimationActive={true}
              animationDuration={1500}
            />
            <Line
              type="natural"
              dataKey="systolic"
              stroke={color}
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 8 }}
              isAnimationActive={true}
              animationDuration={1500}
            />
            <Line
              type="natural"
              dataKey="diastolic"
              stroke="#ffa500"
              strokeWidth={6}
              strokeOpacity={0.1}
              dot={false}
            />
            <Line
              type="natural"
              dataKey="diastolic"
              stroke="#ffa500"
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 8 }}
            />
          </LineChart>
        ) : (
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`gradient-${type}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.9} />
                <stop offset="50%" stopColor={color} stopOpacity={0.5} />
                <stop offset="100%" stopColor={color} stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2c2c3e" />
            <XAxis
              dataKey="time"
              stroke="#ccc"
              angle={-30}
              textAnchor="end"
              interval={Math.ceil(data.length / 6)}
            />
            <YAxis stroke="#ccc" domain={['dataMin - 5', 'dataMax + 5']} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [`${value}`, title]}
            />
            <Area
              type="natural"
              dataKey="value"
              stroke={color}
              fill={`url(#gradient-${type})`}
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 8 }}
              isAnimationActive={true}
              animationDuration={1500}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}