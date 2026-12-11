/**
 * Icônes de l'application — Hugeicons (jeu gratuit « stroke rounded », licence MIT).
 *
 * Fichier généré : chaque icône garde le nom lucide qu'utilisait le code
 * (`Trash2`, `Loader2`…) et dessine son équivalent Hugeicons. Les props
 * restent celles de lucide (`size`, `strokeWidth`, `className`, `color`…).
 * Pour ajouter une icône : choisir le nom sur https://hugeicons.com et
 * l'exporter ici avec `icon(…)`.
 */
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  Alert02Icon,
  AlertCircleIcon,
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowRight02Icon,
  ArrowUp02Icon,
  Attachment01Icon,
  Award01Icon,
  BabyIcon,
  BalanceScaleIcon,
  Bathtub01Icon,
  BookOpen01Icon,
  Briefcase01Icon,
  Building03Icon,
  BulbIcon,
  Calendar01Icon,
  Calendar03Icon,
  Call02Icon,
  Camera01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  ChartDecreaseIcon,
  CheckmarkBadge01Icon,
  CheckmarkCircle02Icon,
  CherryIcon,
  Clock01Icon,
  Coins01Icon,
  ComputerIcon,
  Copy01Icon,
  CreditCardIcon,
  CrossIcon,
  CrosshairIcon,
  DashboardSpeed01Icon,
  Database01Icon,
  Delete02Icon,
  DeliveryTruck01Icon,
  DiamondIcon,
  Download04Icon,
  Dumbbell01Icon,
  Facebook02Icon,
  Factory01Icon,
  FavouriteIcon,
  File02Icon,
  FilterHorizontalIcon,
  FingerPrintIcon,
  FlashIcon,
  GiftIcon,
  Globe02Icon,
  GridViewIcon,
  HashIcon,
  HeadphonesIcon,
  HealthIcon,
  HelpCircleIcon,
  HistoryIcon,
  Home01Icon,
  ImageAdd01Icon,
  InformationCircleIcon,
  InstagramIcon,
  Key01Icon,
  LanguageSkillIcon,
  LaptopIcon,
  Leaf01Icon,
  LeftToRightListBulletIcon,
  LegalHammerIcon,
  Link01Icon,
  LinkSquare02Icon,
  Linkedin02Icon,
  LoaderCircleIcon,
  LocateIcon,
  Location01Icon,
  Login01Icon,
  Logout01Icon,
  Mail01Icon,
  Menu01Icon,
  Message01Icon,
  Message02Icon,
  Money01Icon,
  MusicNote01Icon,
  NewTwitterIcon,
  News01Icon,
  Notification01Icon,
  PackageIcon,
  PackageOutOfStockIcon,
  PackageSearchIcon,
  PartyIcon,
  PauseIcon,
  PencilEdit01Icon,
  PencilEdit02Icon,
  PerfumeIcon,
  PiggyBankIcon,
  PineTreeIcon,
  PlayIcon,
  PlugSocketIcon,
  PrinterIcon,
  RefreshIcon,
  Remove01Icon,
  Restaurant01Icon,
  Rocket01Icon,
  Scissor01Icon,
  Search01Icon,
  SecurityCheckIcon,
  SecurityWarningIcon,
  SentIcon,
  ServerStack03Icon,
  Settings01Icon,
  Share08Icon,
  Shield01Icon,
  ShoppingBag02Icon,
  ShoppingCart01Icon,
  SmartPhone01Icon,
  Sofa01Icon,
  SparklesIcon,
  SquareLock02Icon,
  StarIcon,
  Stethoscope02Icon,
  Store01Icon,
  TShirtIcon,
  Tag01Icon,
  TaskDaily01Icon,
  Tick02Icon,
  TickDouble02Icon,
  Ticket01Icon,
  UnavailableIcon,
  Undo02Icon,
  UndoIcon,
  UserAdd01Icon,
  UserCheck01Icon,
  UserGroupIcon,
  UserIcon,
  ViewIcon,
  ViewOffSlashIcon,
  Wallet01Icon,
  WifiOff01Icon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import { forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from "react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref" | "strokeWidth"> & {
  size?: number | string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
  color?: string;
};
export type AppIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

function hasA11yProp(props: IconProps): boolean {
  return Object.keys(props).some((k) => k === "role" || k === "title" || (k.startsWith("aria-") && k !== "aria-hidden"));
}

function icon(svg: IconSvgElement, name: string): AppIcon {
  const Icon = forwardRef<SVGSVGElement, IconProps>(({ strokeWidth, ...props }, ref) => (
    <HugeiconsIcon
      ref={ref}
      icon={svg}
      {...(hasA11yProp(props) ? {} : { "aria-hidden": true })}
      {...props}
      strokeWidth={strokeWidth === undefined ? undefined : Number(strokeWidth)}
    />
  ));
  Icon.displayName = name;
  return Icon;
}

export const AlertCircle = /*#__PURE__*/ icon(AlertCircleIcon, "AlertCircle");
export const AlertTriangle = /*#__PURE__*/ icon(Alert02Icon, "AlertTriangle");
export const Armchair = /*#__PURE__*/ icon(Sofa01Icon, "Armchair");
export const ArrowLeft = /*#__PURE__*/ icon(ArrowLeft02Icon, "ArrowLeft");
export const ArrowRight = /*#__PURE__*/ icon(ArrowRight02Icon, "ArrowRight");
export const ArrowUp = /*#__PURE__*/ icon(ArrowUp02Icon, "ArrowUp");
export const Award = /*#__PURE__*/ icon(Award01Icon, "Award");
export const Baby = /*#__PURE__*/ icon(BabyIcon, "Baby");
export const BadgeCheck = /*#__PURE__*/ icon(CheckmarkBadge01Icon, "BadgeCheck");
export const Ban = /*#__PURE__*/ icon(UnavailableIcon, "Ban");
export const Banknote = /*#__PURE__*/ icon(Money01Icon, "Banknote");
export const BarChart3 = /*#__PURE__*/ icon(Analytics01Icon, "BarChart3");
export const Bath = /*#__PURE__*/ icon(Bathtub01Icon, "Bath");
export const Bell = /*#__PURE__*/ icon(Notification01Icon, "Bell");
export const BookOpen = /*#__PURE__*/ icon(BookOpen01Icon, "BookOpen");
export const Briefcase = /*#__PURE__*/ icon(Briefcase01Icon, "Briefcase");
export const Building2 = /*#__PURE__*/ icon(Building03Icon, "Building2");
export const Calendar = /*#__PURE__*/ icon(Calendar03Icon, "Calendar");
export const CalendarDays = /*#__PURE__*/ icon(Calendar01Icon, "CalendarDays");
export const Camera = /*#__PURE__*/ icon(Camera01Icon, "Camera");
export const Check = /*#__PURE__*/ icon(Tick02Icon, "Check");
export const CheckCheck = /*#__PURE__*/ icon(TickDouble02Icon, "CheckCheck");
export const CheckCircle = /*#__PURE__*/ icon(CheckmarkCircle02Icon, "CheckCircle");
export const CheckCircle2 = /*#__PURE__*/ icon(CheckmarkCircle02Icon, "CheckCircle2");
export const Cherry = /*#__PURE__*/ icon(CherryIcon, "Cherry");
export const ChevronDown = /*#__PURE__*/ icon(ArrowDown01Icon, "ChevronDown");
export const ChevronLeft = /*#__PURE__*/ icon(ArrowLeft01Icon, "ChevronLeft");
export const ChevronRight = /*#__PURE__*/ icon(ArrowRight01Icon, "ChevronRight");
export const CircleCheck = /*#__PURE__*/ icon(CheckmarkCircle02Icon, "CircleCheck");
export const ClipboardList = /*#__PURE__*/ icon(TaskDaily01Icon, "ClipboardList");
export const Clock = /*#__PURE__*/ icon(Clock01Icon, "Clock");
export const Coins = /*#__PURE__*/ icon(Coins01Icon, "Coins");
export const Copy = /*#__PURE__*/ icon(Copy01Icon, "Copy");
export const CreditCard = /*#__PURE__*/ icon(CreditCardIcon, "CreditCard");
export const Cross = /*#__PURE__*/ icon(CrossIcon, "Cross");
export const Crosshair = /*#__PURE__*/ icon(CrosshairIcon, "Crosshair");
export const Database = /*#__PURE__*/ icon(Database01Icon, "Database");
export const Download = /*#__PURE__*/ icon(Download04Icon, "Download");
export const Dumbbell = /*#__PURE__*/ icon(Dumbbell01Icon, "Dumbbell");
export const ExternalLink = /*#__PURE__*/ icon(LinkSquare02Icon, "ExternalLink");
export const Eye = /*#__PURE__*/ icon(ViewIcon, "Eye");
export const EyeOff = /*#__PURE__*/ icon(ViewOffSlashIcon, "EyeOff");
export const Facebook = /*#__PURE__*/ icon(Facebook02Icon, "Facebook");
export const Factory = /*#__PURE__*/ icon(Factory01Icon, "Factory");
export const FileText = /*#__PURE__*/ icon(File02Icon, "FileText");
export const Fingerprint = /*#__PURE__*/ icon(FingerPrintIcon, "Fingerprint");
export const Gauge = /*#__PURE__*/ icon(DashboardSpeed01Icon, "Gauge");
export const Gavel = /*#__PURE__*/ icon(LegalHammerIcon, "Gavel");
export const Gem = /*#__PURE__*/ icon(DiamondIcon, "Gem");
export const Gift = /*#__PURE__*/ icon(GiftIcon, "Gift");
export const Globe = /*#__PURE__*/ icon(Globe02Icon, "Globe");
export const Hash = /*#__PURE__*/ icon(HashIcon, "Hash");
export const Headphones = /*#__PURE__*/ icon(HeadphonesIcon, "Headphones");
export const Heart = /*#__PURE__*/ icon(FavouriteIcon, "Heart");
export const HeartPulse = /*#__PURE__*/ icon(HealthIcon, "HeartPulse");
export const HelpCircle = /*#__PURE__*/ icon(HelpCircleIcon, "HelpCircle");
export const History = /*#__PURE__*/ icon(HistoryIcon, "History");
export const Home = /*#__PURE__*/ icon(Home01Icon, "Home");
export const ImagePlus = /*#__PURE__*/ icon(ImageAdd01Icon, "ImagePlus");
export const Info = /*#__PURE__*/ icon(InformationCircleIcon, "Info");
export const Instagram = /*#__PURE__*/ icon(InstagramIcon, "Instagram");
export const KeyRound = /*#__PURE__*/ icon(Key01Icon, "KeyRound");
export const Languages = /*#__PURE__*/ icon(LanguageSkillIcon, "Languages");
export const Laptop = /*#__PURE__*/ icon(LaptopIcon, "Laptop");
export const LayoutGrid = /*#__PURE__*/ icon(GridViewIcon, "LayoutGrid");
export const Leaf = /*#__PURE__*/ icon(Leaf01Icon, "Leaf");
export const Lightbulb = /*#__PURE__*/ icon(BulbIcon, "Lightbulb");
export const Link2 = /*#__PURE__*/ icon(Link01Icon, "Link2");
export const Linkedin = /*#__PURE__*/ icon(Linkedin02Icon, "Linkedin");
export const List = /*#__PURE__*/ icon(LeftToRightListBulletIcon, "List");
export const Loader2 = /*#__PURE__*/ icon(LoaderCircleIcon, "Loader2");
export const Locate = /*#__PURE__*/ icon(LocateIcon, "Locate");
export const Lock = /*#__PURE__*/ icon(SquareLock02Icon, "Lock");
export const LogIn = /*#__PURE__*/ icon(Login01Icon, "LogIn");
export const LogOut = /*#__PURE__*/ icon(Logout01Icon, "LogOut");
export const Mail = /*#__PURE__*/ icon(Mail01Icon, "Mail");
export const MapPin = /*#__PURE__*/ icon(Location01Icon, "MapPin");
export const Menu = /*#__PURE__*/ icon(Menu01Icon, "Menu");
export const MessageCircle = /*#__PURE__*/ icon(Message01Icon, "MessageCircle");
export const MessageSquare = /*#__PURE__*/ icon(Message02Icon, "MessageSquare");
export const Minus = /*#__PURE__*/ icon(Remove01Icon, "Minus");
export const Monitor = /*#__PURE__*/ icon(ComputerIcon, "Monitor");
export const Music2 = /*#__PURE__*/ icon(MusicNote01Icon, "Music2");
export const Newspaper = /*#__PURE__*/ icon(News01Icon, "Newspaper");
export const Package = /*#__PURE__*/ icon(PackageIcon, "Package");
export const PackageSearch = /*#__PURE__*/ icon(PackageSearchIcon, "PackageSearch");
export const PackageX = /*#__PURE__*/ icon(PackageOutOfStockIcon, "PackageX");
export const Paperclip = /*#__PURE__*/ icon(Attachment01Icon, "Paperclip");
export const PartyPopper = /*#__PURE__*/ icon(PartyIcon, "PartyPopper");
export const Pause = /*#__PURE__*/ icon(PauseIcon, "Pause");
export const Pen = /*#__PURE__*/ icon(PencilEdit02Icon, "Pen");
export const Pencil = /*#__PURE__*/ icon(PencilEdit01Icon, "Pencil");
export const Phone = /*#__PURE__*/ icon(Call02Icon, "Phone");
export const PiggyBank = /*#__PURE__*/ icon(PiggyBankIcon, "PiggyBank");
export const Play = /*#__PURE__*/ icon(PlayIcon, "Play");
export const Plug = /*#__PURE__*/ icon(PlugSocketIcon, "Plug");
export const Plus = /*#__PURE__*/ icon(Add01Icon, "Plus");
export const Printer = /*#__PURE__*/ icon(PrinterIcon, "Printer");
export const RefreshCw = /*#__PURE__*/ icon(RefreshIcon, "RefreshCw");
export const Rocket = /*#__PURE__*/ icon(Rocket01Icon, "Rocket");
export const RotateCcw = /*#__PURE__*/ icon(UndoIcon, "RotateCcw");
export const Scale = /*#__PURE__*/ icon(BalanceScaleIcon, "Scale");
export const Scissors = /*#__PURE__*/ icon(Scissor01Icon, "Scissors");
export const Search = /*#__PURE__*/ icon(Search01Icon, "Search");
export const Send = /*#__PURE__*/ icon(SentIcon, "Send");
export const ServerCrash = /*#__PURE__*/ icon(ServerStack03Icon, "ServerCrash");
export const Settings = /*#__PURE__*/ icon(Settings01Icon, "Settings");
export const Share2 = /*#__PURE__*/ icon(Share08Icon, "Share2");
export const Shield = /*#__PURE__*/ icon(Shield01Icon, "Shield");
export const ShieldAlert = /*#__PURE__*/ icon(SecurityWarningIcon, "ShieldAlert");
export const ShieldCheck = /*#__PURE__*/ icon(SecurityCheckIcon, "ShieldCheck");
export const Shirt = /*#__PURE__*/ icon(TShirtIcon, "Shirt");
export const ShoppingBag = /*#__PURE__*/ icon(ShoppingBag02Icon, "ShoppingBag");
export const ShoppingCart = /*#__PURE__*/ icon(ShoppingCart01Icon, "ShoppingCart");
export const SlidersHorizontal = /*#__PURE__*/ icon(FilterHorizontalIcon, "SlidersHorizontal");
export const Smartphone = /*#__PURE__*/ icon(SmartPhone01Icon, "Smartphone");
export const Sparkles = /*#__PURE__*/ icon(SparklesIcon, "Sparkles");
export const SprayCan = /*#__PURE__*/ icon(PerfumeIcon, "SprayCan");
export const Star = /*#__PURE__*/ icon(StarIcon, "Star");
export const Stethoscope = /*#__PURE__*/ icon(Stethoscope02Icon, "Stethoscope");
export const Store = /*#__PURE__*/ icon(Store01Icon, "Store");
export const Tag = /*#__PURE__*/ icon(Tag01Icon, "Tag");
export const Ticket = /*#__PURE__*/ icon(Ticket01Icon, "Ticket");
export const Trash2 = /*#__PURE__*/ icon(Delete02Icon, "Trash2");
export const TreePine = /*#__PURE__*/ icon(PineTreeIcon, "TreePine");
export const TrendingDown = /*#__PURE__*/ icon(ChartDecreaseIcon, "TrendingDown");
export const Truck = /*#__PURE__*/ icon(DeliveryTruck01Icon, "Truck");
export const Twitter = /*#__PURE__*/ icon(NewTwitterIcon, "Twitter");
export const Undo2 = /*#__PURE__*/ icon(Undo02Icon, "Undo2");
export const User = /*#__PURE__*/ icon(UserIcon, "User");
export const UserCheck = /*#__PURE__*/ icon(UserCheck01Icon, "UserCheck");
export const UserPlus = /*#__PURE__*/ icon(UserAdd01Icon, "UserPlus");
export const Users = /*#__PURE__*/ icon(UserGroupIcon, "Users");
export const UtensilsCrossed = /*#__PURE__*/ icon(Restaurant01Icon, "UtensilsCrossed");
export const Wallet = /*#__PURE__*/ icon(Wallet01Icon, "Wallet");
export const WifiOff = /*#__PURE__*/ icon(WifiOff01Icon, "WifiOff");
export const X = /*#__PURE__*/ icon(Cancel01Icon, "X");
export const XCircle = /*#__PURE__*/ icon(CancelCircleIcon, "XCircle");
export const Youtube = /*#__PURE__*/ icon(YoutubeIcon, "Youtube");
export const Zap = /*#__PURE__*/ icon(FlashIcon, "Zap");
