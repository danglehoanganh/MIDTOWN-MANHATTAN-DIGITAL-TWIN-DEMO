import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Layout,
  Tooltip,
  Popover,
  Space,
  Spin,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  AppstoreOutlined,
  ClockCircleOutlined,
  CloudOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  LinkOutlined,
  MoonOutlined,
  SunOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import useCityData from "./hooks/useCityData.js";
import useLiveWeather from "./hooks/useLiveWeather.js";
import { normalizeBuildings } from "./lib/geo.js";
import { getSimulatedHistory, getSimulatedMetrics } from "./lib/simulate.js";
import { getNewYorkHour, getWeatherDescription } from "./lib/weather.js";

const CityScene = lazy(() => import("./scene/CityScene.jsx"));
const BuildingDetails = lazy(() => import("./components/BuildingDetails.jsx"));
const { Header, Content, Footer } = Layout;
const { Text, Title } = Typography;

function useMobileLayout() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const update = () => setMobile(window.matchMedia("(max-width: 760px)").matches);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return mobile;
}

function LayerControls({ layers, onChange }) {
  return (
    <div className="layer-controls">
      {[
        ["buildings", "Buildings"],
        ["roads", "Road grid · illustrative"],
        ["water", "Hudson River · illustrative"],
        ["labels", "Labels"],
      ].map(([key, label]) => (
        <div className="layer-control" key={key}>
          <Text>{label}</Text>
          <Switch
            size="small"
            checked={layers[key]}
            onChange={(checked) => onChange(key, checked)}
            aria-label={`Toggle ${label}`}
          />
        </div>
      ))}
    </div>
  );
}

function LoadingOverlay({ message }) {
  return (
    <div className="scene-loading">
      <Spin size="large" />
      <Text>{message}</Text>
    </div>
  );
}

export default function App() {
  const { loading, error, buildings: rawBuildings, isMock } = useCityData();
  const weather = useLiveWeather();
  const mobile = useMobileLayout();
  const buildings = useMemo(() => normalizeBuildings(rawBuildings), [rawBuildings]);
  const [selectedId, setSelectedId] = useState(null);
  const [rushHour, setRushHour] = useState(false);
  const [isNight, setIsNight] = useState(false);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [layers, setLayers] = useState({
    buildings: true,
    roads: true,
    water: false,
    labels: true,
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isMapFullscreen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const exitOnEscape = (event) => {
      if (event.key === "Escape") setIsMapFullscreen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", exitOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", exitOnEscape);
    };
  }, [isMapFullscreen]);

  const date = useMemo(() => new Date(now), [now]);
  const hour = useMemo(() => getNewYorkHour(date), [date]);
  const newYorkTime = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h12",
      }).format(date),
    [date],
  );
  const newYorkDate = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(date),
    [date],
  );

  const metricsById = useMemo(
    () =>
      new Map(
        buildings.map((building) => [
          building.id,
          getSimulatedMetrics(building, hour, rushHour),
        ]),
      ),
    [buildings, hour, rushHour],
  );

  const topBuildings = useMemo(
    () =>
      buildings
        .map((building) => ({
          ...building,
          metrics: metricsById.get(building.id),
        }))
        .sort((left, right) => right.metrics.electricity - left.metrics.electricity)
        .slice(0, 10),
    [buildings, metricsById],
  );

  const totalLoad = useMemo(
    () =>
      [...metricsById.values()].reduce(
        (total, metrics) => total + metrics.electricity,
        0,
      ),
    [metricsById],
  );
  const averageTemperature = useMemo(() => {
    if (!metricsById.size) return 0;
    return (
      [...metricsById.values()].reduce(
        (total, metrics) => total + metrics.temperature,
        0,
      ) / metricsById.size
    );
  }, [metricsById]);
  const busiestBuilding = useMemo(
    () =>
      buildings
        .map((building) => ({
          building,
          occupancy: metricsById.get(building.id)?.occupancy ?? 0,
        }))
        .sort((left, right) => right.occupancy - left.occupancy)[0],
    [buildings, metricsById],
  );

  const selectedBuilding = buildings.find((building) => building.id === selectedId);
  const selectedMetrics = selectedBuilding ? metricsById.get(selectedId) : null;
  const history = useMemo(
    () =>
      selectedBuilding
        ? getSimulatedHistory(selectedBuilding, hour, rushHour)
        : [],
    [selectedBuilding, hour, rushHour],
  );

  const toggleLayer = (key, value) =>
    setLayers((current) => ({ ...current, [key]: value }));

  const columns = [
    {
      title: "Building",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
      render: (name, building) => (
        <span className="building-cell">
          {building.isLandmark && <span className="landmark-dot" />}
          {name}
        </span>
      ),
    },
    {
      title: "Load",
      key: "load",
      width: 82,
      align: "right",
      render: (_, building) => `${building.metrics.electricity.toFixed(1)} kW`,
    },
  ];

  return (
    <Layout
      className={`app-shell min-h-screen${isMapFullscreen ? " app-shell--map-fullscreen" : ""}`}
    >
      <Header className="site-header flex items-center justify-between">
        <div className="brand">
          <div className="brand-mark">T</div>
          <div>
            <Text className="brand-kicker">FIELD / NEW YORK CITY</Text>
            <Title level={4}>Midtown Manhattan digital twin</Title>
          </div>
        </div>

        <div className="header-controls">
          <div className="header-toggle">
            <ThunderboltOutlined className={rushHour ? "event-icon active" : "event-icon"} />
            <span className="toggle-label">Rush hour · sim</span>
            <Switch
              checked={rushHour}
              onChange={setRushHour}
              aria-label="Toggle simulated rush-hour activity"
            />
          </div>
          {rushHour && (
            <Tag color="volcano" className="scenario-tag">
              Simulated scenario
            </Tag>
          )}
          <Tooltip title="Live road conditions open on the official 511NY map. Road-speed data is not embedded in this demo.">
            <Button
              icon={<LinkOutlined />}
              href="https://511ny.org/"
              target="_blank"
              rel="noreferrer"
              className="traffic-source-button"
            >
              Live traffic
            </Button>
          </Tooltip>
          <div className="header-toggle night-toggle">
            {isNight ? <MoonOutlined /> : <SunOutlined />}
            <span className="toggle-label">{isNight ? "Night" : "Day"}</span>
            <Switch
              checked={isNight}
              onChange={setIsNight}
              aria-label="Toggle day and night lighting"
            />
          </div>
          <Popover
            trigger="click"
            placement="bottomRight"
            content={<LayerControls layers={layers} onChange={toggleLayer} />}
          >
            <Button icon={<AppstoreOutlined />} className="layers-button">
              Layers
            </Button>
          </Popover>
        </div>
      </Header>

      <Content className="dashboard-content">
        {isMock && (
          <Alert
            className="source-alert"
            type="warning"
            showIcon
            message="Mock footprints · real building geometry is not loaded"
            description="Overpass was unavailable when this demo was prepared. Buildings are illustrative; all metrics are simulated."
          />
        )}
        {error && (
          <Alert
            className="source-alert"
            type="error"
            showIcon
            message="Building data could not be loaded"
            description={error}
          />
        )}

        <section className="kpi-grid grid gap-3" aria-label="Midtown live conditions and simulated metrics">
          <Card className="kpi-card live-kpi-card">
            <Statistic
              title="New York local time"
              value={newYorkTime}
              valueStyle={{ fontSize: 20 }}
            />
            <Space size={6}>
              <ClockCircleOutlined />
              <Text type="secondary">{newYorkDate} · Eastern Time</Text>
            </Space>
          </Card>
          <Card className="kpi-card live-kpi-card">
            <Statistic
              title="Current weather · Midtown"
              value={weather.current?.temperature_2m ?? "—"}
              suffix={weather.current ? "°F" : ""}
              precision={weather.current ? 1 : undefined}
              valueStyle={{ fontSize: 20 }}
            />
            <Space size={6}>
              <CloudOutlined />
              <Text type="secondary">
                {weather.current
                  ? getWeatherDescription(weather.current.weather_code)
                  : weather.loading
                    ? "Fetching live conditions…"
                    : `Unavailable: ${weather.error}`}
              </Text>
            </Space>
            {weather.current && (
              <Text type="secondary" className="weather-updated">
                Open-Meteo · {weather.current.time} local
              </Text>
            )}
            {weather.error && weather.current && (
              <Tooltip title={weather.error}>
                <Text type="danger" className="weather-updated">
                  Latest refresh failed
                </Text>
              </Tooltip>
            )}
          </Card>
          <Card className="kpi-card">
            <Statistic
              title="Total district load"
              value={totalLoad}
              precision={0}
              suffix="kW"
            />
            <Tag color="cyan">Simulated data</Tag>
          </Card>
          <Card className="kpi-card">
            <Statistic
              title="Average indoor temperature"
              value={averageTemperature}
              precision={1}
              suffix="°C"
            />
            <Tag color="cyan">Simulated data</Tag>
          </Card>
          <Card className="kpi-card busiest-card">
            <Statistic
              title="Busiest building"
              value={busiestBuilding?.building.name ?? "—"}
              valueStyle={{ fontSize: 17 }}
            />
            <Space size={6}>
              <Tag color="cyan">Simulated data</Tag>
              {busiestBuilding && <Text type="secondary">{busiestBuilding.occupancy}% occupied</Text>}
            </Space>
          </Card>
        </section>

        <section
          className={`scene-section${isMapFullscreen ? " scene-section--fullscreen" : ""}`}
        >
          <div className="scene-stage">
            {!loading && !error && buildings.length > 0 && (
              <Suspense fallback={<LoadingOverlay message="Loading 3D neighborhood…" />}>
                <CityScene
                  buildings={buildings}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  layers={layers}
                  isNight={isNight}
                  rushHour={rushHour}
                  fitKey={isMapFullscreen}
                />
              </Suspense>
            )}
            {loading && <LoadingOverlay message="Loading building footprints…" />}
            {!loading && !error && buildings.length === 0 && (
              <div className="scene-message">
                <Alert
                  type="error"
                  showIcon
                  message="No valid building footprints found"
                  description="Check that /public/data/buildings.geojson contains valid Polygon or MultiPolygon features."
                />
              </div>
            )}
            <div className="scene-caption">
              <span className="caption-dot" />
              MIDTOWN MANHATTAN · NEW YORK
              {!isMock && <Tag color="green">OPENSTREETMAP GEOMETRY</Tag>}
              {isMock && <Tag color="orange">MOCK GEOMETRY</Tag>}
            </div>
            <div className="scene-help">Drag to orbit · scroll to zoom · click a building</div>
            <Button
              className="map-fullscreen-button"
              icon={isMapFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
              onClick={() => setIsMapFullscreen((current) => !current)}
              aria-label={isMapFullscreen ? "Exit fullscreen map" : "Expand map fullscreen"}
            >
              {isMapFullscreen ? "Exit map" : "Expand map"}
            </Button>

            <Card
              size="small"
              className="building-table-card"
              title="Top 10 building load"
              extra={<Tag color="cyan">Simulated data</Tag>}
            >
              <Table
                size="small"
                rowKey="id"
                columns={columns}
                dataSource={topBuildings}
                pagination={false}
                scroll={{ y: mobile ? 120 : 190 }}
                onRow={(building) => ({
                  onClick: () => setSelectedId(building.id),
                })}
                rowClassName={(building) =>
                  building.id === selectedId ? "selected-building-row" : ""
                }
                locale={{ emptyText: loading ? "Loading…" : "No buildings available" }}
              />
            </Card>

            {rushHour && (
              <div className="traffic-indicator">
                <span className="traffic-pulse" />
                Simulated rush-hour activity
              </div>
            )}
          </div>
        </section>
      </Content>

      <Footer className="site-footer">
        <span>
          ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap contributors
          </a>{" "}
          · ODbL. Midtown buildings are a static snapshot. Weather:{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>{" "}
          (15-minute model updates). Road speeds: 511NY external live map. Building energy,
          occupancy, water and rush-hour activity are simulated.
        </span>
        <Tag color="cyan">All IoT metrics simulated</Tag>
      </Footer>

      {selectedBuilding && (
        <Suspense fallback={null}>
          <BuildingDetails
            building={selectedBuilding}
            metrics={selectedMetrics}
            history={history}
            rushHour={rushHour}
            mobile={mobile}
            onClose={() => setSelectedId(null)}
          />
        </Suspense>
      )}
    </Layout>
  );
}
