import {
  Add as AddIcon,
  Assessment as AssessmentIcon,
  Close as CloseIcon,
  ContentCopy as ContentCopyIcon,
  Delete as DeleteIcon,
  DeleteSweep as DeleteSweepIcon,
  Deselect as DeselectIcon,
  Download as DownloadIcon,
  Edit as EditIcon,
  Launch as LaunchIcon,
  Link as LinkIcon,
  QrCode as QrCodeIcon,
  Security as SecurityIcon,
  SelectAll as SelectAllIcon,
  Timeline as TimelineIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Collapse,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControlLabel,
  GridLegacy as Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useState, useRef } from "react";
import useAuthStore, { type LinkEntry } from "~/stores/auth";
import type { Route } from "./+types/home";
import QRCode from 'qrcode';

export function meta({}: Route.MetaArgs) {
  return [
    { title: "PSU Link Shortener" },
    {
      name: "description",
      content: "Create short URLs for Prince of Songkla University",
    },
  ];
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function Home() {
  const {
    user,
    isAuthenticated,
    logout,
    createLink,
    getLinks,
    updateLink,
    deleteLink,
    getLinkById,
  } = useAuthStore();
  const [originalUrl, setOriginalUrl] = useState("");
  const [description, setDescription] = useState("");
  const [withLogo, setWithLogo] = useState(false);
  const [qrSubtitle, setQrSubtitle] = useState("");
  const [createdLink, setCreatedLink] = useState<any>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userLinks, setUserLinks] = useState<LinkEntry[]>([]);
  const [editingLink, setEditingLink] = useState<LinkEntry | null>(null);
  const [showStats, setShowStats] = useState<{ [key: number]: boolean }>({});
  const [activeTab, setActiveTab] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<number | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [selectedLinks, setSelectedLinks] = useState<Set<number>>(new Set());
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [showQrDialog, setShowQrDialog] = useState(false);
  const [currentQrUrl, setCurrentQrUrl] = useState("");
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const handleLogout = async () => {
    await logout();
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadUserLinks();
    }
  }, [isAuthenticated]);

  const loadUserLinks = async () => {
    const links = await getLinks({ max: 50, sort: "createdAt", order: "DESC" });
    if (links) {
      setUserLinks(links);
    }
  };

  const generateQRCode = async (url: string): Promise<string> => {
    try {
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      return qrDataUrl;
    } catch (error) {
      console.error('Error generating QR code:', error);
      return '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setCreatedLink(null);
    setQrCodeDataUrl("");

    try {
      const newLink = await createLink({
        originalUrl,
        description: description || undefined,
        withLogo,
        qrSubtitle: qrSubtitle || undefined,
      });

      if (newLink) {
        setCreatedLink(newLink);
        const shortUrl = `https://trip.psu.ac.th/link-api/links/redirect/${newLink.shortCode}`;
        const qrDataUrl = await generateQRCode(shortUrl);
        setQrCodeDataUrl(qrDataUrl);
        setOriginalUrl("");
        setDescription("");
        setWithLogo(false);
        setQrSubtitle("");
        await loadUserLinks(); // Refresh the list
      } else {
        setError("Failed to create short URL. Please try again.");
      }
    } catch (err) {
      setError("An error occurred while creating the short URL.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (link: LinkEntry) => {
    setEditingLink(link);
    setOriginalUrl(link.originalUrl);
    setDescription(link.description || "");
    setWithLogo(link.withLogo || false);
    setQrSubtitle(link.qrSubtitle || "");
    setActiveTab(0);
    setError(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLink) return;

    setIsLoading(true);
    setError(null);
    setQrCodeDataUrl("");

    try {
      const updatedLink = await updateLink(editingLink.id, {
        originalUrl,
        description: description || undefined,
        withLogo,
        qrSubtitle: qrSubtitle || undefined,
      });

      if (updatedLink) {
        setEditingLink(null);
        setOriginalUrl("");
        setDescription("");
        setWithLogo(false);
        setQrSubtitle("");
        await loadUserLinks();
        setCreatedLink(updatedLink);
        const shortUrl = `https://trip.psu.ac.th/link-api/links/redirect/${updatedLink.shortCode}`;
        const qrDataUrl = await generateQRCode(shortUrl);
        setQrCodeDataUrl(qrDataUrl);
      } else {
        setError("Failed to update link. Please try again.");
      }
    } catch (err) {
      setError("An error occurred while updating the link.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteClick = (linkId: number) => {
    setLinkToDelete(linkId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (linkToDelete === null) return;

    const success = await deleteLink(linkToDelete);
    if (success) {
      await loadUserLinks();
      setSnackbarOpen(true);
    } else {
      setError("Failed to delete link. Please try again.");
    }
    setDeleteDialogOpen(false);
    setLinkToDelete(null);
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setLinkToDelete(null);
  };

  const handleSelectLink = (linkId: number) => {
    setSelectedLinks((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(linkId)) {
        newSet.delete(linkId);
      } else {
        newSet.add(linkId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedLinks.size === userLinks.length) {
      setSelectedLinks(new Set());
    } else {
      setSelectedLinks(new Set(userLinks.map((link) => link.id)));
    }
  };

  const handleBulkDeleteClick = () => {
    setBulkDeleteDialogOpen(true);
  };

  const handleBulkDeleteConfirm = async () => {
    const deletePromises = Array.from(selectedLinks).map((linkId) =>
      deleteLink(linkId)
    );
    const results = await Promise.all(deletePromises);

    const successCount = results.filter((success) => success).length;
    if (successCount > 0) {
      await loadUserLinks();
      setSelectedLinks(new Set());
      setSnackbarOpen(true);
    }

    if (successCount < selectedLinks.size) {
      setError(
        `Failed to delete ${
          selectedLinks.size - successCount
        } link(s). Please try again.`
      );
    }

    setBulkDeleteDialogOpen(false);
  };

  const handleBulkDeleteCancel = () => {
    setBulkDeleteDialogOpen(false);
  };

  const showQRCode = async (shortCode: string) => {
    const shortUrl = `https://trip.psu.ac.th/link-api/links/redirect/${shortCode}`;
    setCurrentQrUrl(shortUrl);
    setShowQrDialog(true);
    
    // Generate QR code for dialog
    setTimeout(async () => {
      if (qrCanvasRef.current) {
        try {
          await QRCode.toCanvas(qrCanvasRef.current, shortUrl, {
            width: 300,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });
        } catch (error) {
          console.error('Error generating QR code:', error);
        }
      }
    }, 100);
  };

  const downloadQRCode = () => {
    if (qrCanvasRef.current) {
      const link = document.createElement('a');
      link.download = `qr-code-${currentQrUrl.split('/').pop()}.png`;
      link.href = qrCanvasRef.current.toDataURL();
      link.click();
    }
  };

  const toggleStats = (linkId: number) => {
    setShowStats((prev) => ({
      ...prev,
      [linkId]: !prev[linkId],
    }));
  };

  const cancelEdit = () => {
    setEditingLink(null);
    setOriginalUrl("");
    setDescription("");
    setWithLogo(false);
    setQrSubtitle("");
    setError(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSnackbarOpen(true);
  };

  const getSecurityColor = (level: string) => {
    switch (level) {
      case "safe":
        return "success";
      case "dangerous":
        return "error";
      case "risky":
        return "warning";
      default:
        return "info";
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
    if (newValue === 1) {
      cancelEdit();
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography
        variant="h3"
        component="h1"
        gutterBottom
        align="center"
        color="primary"
      >
        <LinkIcon sx={{ fontSize: 40, mr: 2, verticalAlign: "middle" }} />
        PSU Link Shortener
      </Typography>

      {isAuthenticated && user ? (
        <Box>
          <Paper elevation={1} sx={{ p: 2, mb: 3, bgcolor: "primary.50" }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography variant="h6">Welcome, {user.username}!</Typography>
              <Button
                variant="outlined"
                color="error"
                onClick={handleLogout}
                startIcon={<CloseIcon />}
              >
                Logout
              </Button>
            </Box>
          </Paper>

          <Paper elevation={2} sx={{ mb: 3 }}>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              variant="fullWidth"
              sx={{ borderBottom: 1, borderColor: "divider" }}
            >
              <Tab
                icon={editingLink ? <EditIcon /> : <AddIcon />}
                label={editingLink ? "Edit URL" : "Create URL"}
                iconPosition="start"
              />
              <Tab
                icon={<AssessmentIcon />}
                label={`Manage URLs (${userLinks.length})`}
                iconPosition="start"
              />
            </Tabs>

            <CustomTabPanel value={activeTab} index={0}>
              <Card elevation={1}>
                <CardContent>
                  <Typography variant="h5" gutterBottom>
                    {editingLink ? "Edit Short URL" : "Create Short URL"}
                  </Typography>

                  {editingLink && (
                    <Alert
                      severity="info"
                      sx={{ mb: 2 }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={cancelEdit}
                        >
                          Cancel Edit
                        </Button>
                      }
                    >
                      <strong>Editing:</strong> {editingLink.shortCode}
                    </Alert>
                  )}

                  <Box
                    component="form"
                    onSubmit={editingLink ? handleUpdate : handleSubmit}
                    sx={{ mt: 2 }}
                  >
                    <TextField
                      fullWidth
                      label="Original URL"
                      type="url"
                      value={originalUrl}
                      onChange={(e) => setOriginalUrl(e.target.value)}
                      required
                      placeholder="https://www.example.com"
                      sx={{ mb: 2 }}
                      variant="outlined"
                    />

                    <TextField
                      fullWidth
                      label="Description (optional)"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your link"
                      sx={{ mb: 2 }}
                      variant="outlined"
                      multiline
                      rows={2}
                    />

                    <Box sx={{ mb: 2 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={withLogo}
                            onChange={(e) => setWithLogo(e.target.checked)}
                          />
                        }
                        label="Include PSU logo in QR code"
                      />
                    </Box>

                    <TextField
                      fullWidth
                      label="QR Code Subtitle (optional)"
                      value={qrSubtitle}
                      onChange={(e) => setQrSubtitle(e.target.value)}
                      placeholder="Add subtitle for QR code"
                      sx={{ mb: 3 }}
                      variant="outlined"
                    />

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={isLoading}
                      startIcon={editingLink ? <EditIcon /> : <AddIcon />}
                      sx={{ minWidth: 200 }}
                    >
                      {isLoading
                        ? editingLink
                          ? "Updating..."
                          : "Creating..."
                        : editingLink
                        ? "Update URL"
                        : "Create Short URL"}
                    </Button>
                  </Box>

                  {error && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {error}
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </CustomTabPanel>

            <CustomTabPanel value={activeTab} index={1}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography variant="h5" gutterBottom sx={{ mb: 0 }}>
                  Manage Your URLs
                </Typography>
                {userLinks.length > 0 && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={
                        selectedLinks.size === userLinks.length ? (
                          <DeselectIcon />
                        ) : (
                          <SelectAllIcon />
                        )
                      }
                      onClick={handleSelectAll}
                    >
                      {selectedLinks.size === userLinks.length
                        ? "Deselect All"
                        : "Select All"}
                    </Button>
                    {selectedLinks.size > 0 && (
                      <Button
                        size="small"
                        variant="contained"
                        color="error"
                        startIcon={<DeleteSweepIcon />}
                        onClick={handleBulkDeleteClick}
                      >
                        Delete Selected ({selectedLinks.size})
                      </Button>
                    )}
                  </Stack>
                )}
              </Box>

              {userLinks.length === 0 ? (
                <Card elevation={1}>
                  <CardContent sx={{ textAlign: "center", py: 6 }}>
                    <LinkIcon
                      sx={{ fontSize: 64, color: "text.secondary", mb: 2 }}
                    />
                    <Typography variant="h6" color="text.secondary">
                      You haven't created any short URLs yet.
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={() => setActiveTab(0)}
                      sx={{ mt: 2 }}
                      startIcon={<AddIcon />}
                    >
                      Create Your First URL
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Grid container spacing={2}>
                  {userLinks.map((link) => (
                    <Grid xs={12} key={link.id}>
                      <Card
                        elevation={1}
                        sx={{
                          transition: "elevation 0.2s",
                          "&:hover": { elevation: 3 },
                          border: selectedLinks.has(link.id) ? 2 : 0,
                          borderColor: selectedLinks.has(link.id)
                            ? "primary.main"
                            : "transparent",
                        }}
                      >
                        <CardContent>
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              mb: 2,
                            }}
                          >
                            <Box
                              sx={{ display: "flex", alignItems: "flex-start" }}
                            >
                              <Checkbox
                                checked={selectedLinks.has(link.id)}
                                onChange={() => handleSelectLink(link.id)}
                                sx={{ mt: -1, mr: 1 }}
                              />
                              <Box sx={{ flex: 1, mr: 2 }}>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    mb: 1,
                                  }}
                                >
                                  <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{ mr: 1 }}
                                  >
                                    <Link
                                      href={`https://trip.psu.ac.th/link-api/links/redirect/${link.shortCode}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      underline="hover"
                                    >
                                      https://trip.psu.ac.th/link-api/links/redirect/
                                      {link.shortCode}
                                    </Link>
                                  </Typography>
                                  <Tooltip title="Copy to clipboard">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        copyToClipboard(
                                          `https://trip.psu.ac.th/link-api/links/redirect/${link.shortCode}`
                                        )
                                      }
                                    >
                                      <ContentCopyIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Box>

                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{ mb: 1 }}
                                >
                                  <strong>Original:</strong>{" "}
                                  <Link
                                    href={link.originalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    underline="hover"
                                  >
                                    {link.originalUrl}
                                  </Link>
                                  <Tooltip title="Open original URL">
                                    <IconButton
                                      size="small"
                                      href={link.originalUrl}
                                      target="_blank"
                                    >
                                      <LaunchIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Typography>

                                {link.description && (
                                  <Typography variant="body2" sx={{ mb: 1 }}>
                                    <strong>Description:</strong>{" "}
                                    {link.description}
                                  </Typography>
                                )}

                                <Box
                                  sx={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: 1,
                                    mt: 1,
                                  }}
                                >
                                  <Chip
                                    size="small"
                                    label={link.securityLevel}
                                    color={
                                      getSecurityColor(
                                        link.securityLevel
                                      ) as any
                                    }
                                    icon={<SecurityIcon />}
                                  />
                                  <Chip
                                    size="small"
                                    label={`${link.accessCount} views`}
                                    variant="outlined"
                                    icon={<TimelineIcon />}
                                  />
                                  <Chip
                                    size="small"
                                    label={link.enabled ? "Active" : "Disabled"}
                                    color={link.enabled ? "success" : "default"}
                                    variant="outlined"
                                  />
                                  <Chip
                                    size="small"
                                    label={new Date(
                                      link.createdAt
                                    ).toLocaleDateString()}
                                    variant="outlined"
                                  />
                                </Box>
                              </Box>
                            </Box>

                            <Box
                              sx={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 1,
                              }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                color="warning"
                                startIcon={<EditIcon />}
                                onClick={() => handleEdit(link)}
                              >
                                Edit
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color="info"
                                startIcon={
                                  showStats[link.id] ? (
                                    <VisibilityOffIcon />
                                  ) : (
                                    <VisibilityIcon />
                                  )
                                }
                                onClick={() => toggleStats(link.id)}
                              >
                                {showStats[link.id] ? "Hide" : "Stats"}
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color="info"
                                startIcon={<QrCodeIcon />}
                                onClick={() => showQRCode(link.shortCode)}
                              >
                                QR Code
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={() => handleDeleteClick(link.id)}
                              >
                                Delete
                              </Button>
                            </Box>
                          </Box>

                          <Collapse in={showStats[link.id]}>
                            <Divider sx={{ mb: 2 }} />
                            <Paper
                              elevation={0}
                              sx={{ bgcolor: "grey.50", p: 2 }}
                            >
                              <Grid container spacing={2}>
                                <Grid xs={12} md={6}>
                                  <Typography variant="subtitle2" gutterBottom>
                                    <AssessmentIcon
                                      sx={{ verticalAlign: "middle", mr: 1 }}
                                    />
                                    Statistics
                                  </Typography>
                                  <Typography variant="body2">
                                    Total Access Count: {link.accessCount}
                                  </Typography>
                                  <Typography variant="body2">
                                    Security Level: {link.securityLevel}
                                  </Typography>
                                  <Typography variant="body2">
                                    Page Title:{" "}
                                    {link.pageTitle || "Not detected"}
                                  </Typography>
                                </Grid>
                                <Grid xs={12} md={6}>
                                  <Typography variant="subtitle2" gutterBottom>
                                    <TimelineIcon
                                      sx={{ verticalAlign: "middle", mr: 1 }}
                                    />
                                    Timeline
                                  </Typography>
                                  <Typography variant="body2">
                                    Created:{" "}
                                    {new Date(link.createdAt).toLocaleString()}
                                  </Typography>
                                  <Typography variant="body2">
                                    Updated:{" "}
                                    {new Date(link.updatedAt).toLocaleString()}
                                  </Typography>
                                  <Typography variant="body2">
                                    Security Check:{" "}
                                    {new Date(
                                      link.securityLevelUpdatedAt
                                    ).toLocaleString()}
                                  </Typography>
                                </Grid>
                              </Grid>
                            </Paper>
                          </Collapse>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CustomTabPanel>
          </Paper>

          {/* Success Message */}
          {createdLink && (
            <Alert
              severity="success"
              sx={{ mt: 3 }}
              onClose={() => setCreatedLink(null)}
            >
              <Typography variant="h6" gutterBottom>
                Short URL {editingLink ? "Updated" : "Created"} Successfully!
              </Typography>
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2">
                  <strong>Original URL:</strong>
                  <Link
                    href={createdLink.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ ml: 1 }}
                  >
                    {createdLink.originalUrl}
                  </Link>
                </Typography>
                <Typography variant="body2">
                  <strong>Short Code:</strong> {createdLink.shortCode}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", mt: 1 }}>
                  <Typography variant="body2">
                    <strong>Short URL:</strong>
                  </Typography>
                  <Link
                    href={`https://trip.psu.ac.th/link-api/links/redirect/${createdLink.shortCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ ml: 1 }}
                  >
                    https://trip.psu.ac.th/link-api/links/redirect/
                    {createdLink.shortCode}
                  </Link>
                  <Tooltip title="Copy to clipboard">
                    <IconButton
                      size="small"
                      onClick={() =>
                        copyToClipboard(
                          `https://trip.psu.ac.th/link-api/links/redirect/${createdLink.shortCode}`
                        )
                      }
                      sx={{ ml: 1 }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
                {qrCodeDataUrl && (
                  <Box sx={{ mt: 2, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>QR Code:</strong>
                    </Typography>
                    <img 
                      src={qrCodeDataUrl} 
                      alt="QR Code" 
                      style={{ maxWidth: '200px', height: 'auto' }}
                    />
                    <Box sx={{ mt: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={() => {
                          const link = document.createElement('a');
                          link.download = `qr-code-${createdLink.shortCode}.png`;
                          link.href = qrCodeDataUrl;
                          link.click();
                        }}
                      >
                        Download QR Code
                      </Button>
                    </Box>
                  </Box>
                )}
                {createdLink.description && (
                  <Typography variant="body2">
                    <strong>Description:</strong> {createdLink.description}
                  </Typography>
                )}
                <Typography variant="body2">
                  <strong>Security Level:</strong>
                  <Chip
                    size="small"
                    label={createdLink.securityLevel}
                    color={getSecurityColor(createdLink.securityLevel) as any}
                    sx={{ ml: 1 }}
                  />
                </Typography>
                <Typography variant="body2">
                  <strong>{editingLink ? "Updated" : "Created"} At:</strong>{" "}
                  {new Date(
                    createdLink.updatedAt || createdLink.createdAt
                  ).toLocaleString()}
                </Typography>
              </Box>
            </Alert>
          )}
        </Box>
      ) : (
        <Card elevation={2} sx={{ textAlign: "center", py: 6 }}>
          <CardContent>
            <LinkIcon sx={{ fontSize: 80, color: "primary.main", mb: 2 }} />
            <Typography variant="h4" gutterBottom color="primary">
              PSU Link Shortener
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Please log in to create and manage short URLs
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            Are you sure you want to delete this link? This action cannot be
            undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="primary">
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            autoFocus
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog
        open={bulkDeleteDialogOpen}
        onClose={handleBulkDeleteCancel}
        aria-labelledby="bulk-delete-dialog-title"
        aria-describedby="bulk-delete-dialog-description"
      >
        <DialogTitle id="bulk-delete-dialog-title">
          Confirm Bulk Delete
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="bulk-delete-dialog-description">
            Are you sure you want to delete {selectedLinks.size} selected
            link(s)? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleBulkDeleteCancel} color="primary">
            Cancel
          </Button>
          <Button
            onClick={handleBulkDeleteConfirm}
            color="error"
            variant="contained"
            startIcon={<DeleteSweepIcon />}
            autoFocus
          >
            Delete {selectedLinks.size} Link(s)
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog
        open={showQrDialog}
        onClose={() => setShowQrDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <QrCodeIcon sx={{ mr: 1 }} />
            QR Code
          </Box>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {currentQrUrl}
          </Typography>
          <canvas ref={qrCanvasRef} style={{ maxWidth: '100%' }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowQrDialog(false)}>
            Close
          </Button>
          <Button 
            onClick={downloadQRCode}
            variant="contained"
            startIcon={<DownloadIcon />}
          >
            Download
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Snackbar */}
      {snackbarOpen && (
        <Alert
          severity="success"
          sx={{ position: "fixed", bottom: 16, right: 16, zIndex: 1000 }}
          onClose={() => setSnackbarOpen(false)}
        >
          Action completed successfully!
        </Alert>
      )}
    </Container>
  );
}
