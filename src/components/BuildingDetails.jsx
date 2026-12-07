import { Drawer, Empty, Statistic, Tag, Typography } from "antd";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const { Text, Title } = Typography;

export default function BuildingDetails({
  building,
  metrics,
  history,
  rushHour,
  mobile,
  onClose,
}) {
  return (
    <Drawer
      open={Boolean(building)}
      onClose={onClose}
      placement={mobile ? "bottom" : "right"}
      width={390}
      height="76vh"
      title="Building twin"
      className="building-drawer"
      destroyOnHidden
    >
      {building && metrics ? (
        <div className="details-content">
          <div className="details-heading">
            <div>
              <Text className="eyebrow">{building.isLandmark ? "MIDTOWN LANDMARK" : "BUILDING"}</Text>
              <Title level={4}>{building.name}</Title>
            </div>
            {building.isLandmark && <Tag color="gold">Focus building</Tag>}
          </div>

          <div className="details-meta">
            <Text type="secondary">ID</Text>
            <Text code>{building.id}</Text>
            <Text type="secondary">Height</Text>
            <Text>
              {building.height} m{" "}
              <Tag color={building.heightSource === "approximate" ? "orange" : "blue"}>
                {building.heightSource}
              </Tag>
            </Text>
          </div>

          <div className="simulation-note">
            <Tag color="cyan">Simulated data</Tag>
            {rushHour && <Tag color="volcano">Simulated rush hour</Tag>}
          </div>

          <div className="detail-stat-grid">
            <Statistic title="Electricity" value={metrics.electricity} suffix="kW" precision={1} />
            <Statistic title="Water" value={metrics.water} suffix="m³/h" precision={2} />
            <Statistic title="Indoor temperature" value={metrics.temperature} suffix="°C" precision={1} />
            <Statistic title="Occupancy" value={metrics.occupancy} suffix="%" />
          </div>

          <div className="chart-heading">
            <div>
              <Text strong>Last 24 simulated hours</Text>
              <br />
              <Text type="secondary">Electricity load · kW</Text>
            </div>
            <Tag color="cyan">Simulated data</Tag>
          </div>
          {history.length ? (
            <div className="history-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="#e8eef1" strokeDasharray="3 3" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={5} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, borderColor: "#e5ecef" }}
                    formatter={(value) => [`${value} kW`, "Electricity"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="electricity"
                    stroke="#138a81"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty description="No simulation history" />
          )}
          <Text className="drawer-disclaimer">
            Metrics are generated in this browser from a seeded daily curve. They are not live sensor
            readings.
          </Text>
        </div>
      ) : (
        <Empty description="Select a building to inspect its simulated metrics" />
      )}
    </Drawer>
  );
}
