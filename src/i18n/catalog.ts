/**
 * Catalogue de référence (français). Généré à la main : un espace de noms
 * par domaine, un fichier JSON par langue et par espace (messages/<langue>/).
 *
 * Ajouter un espace de noms : créer messages/fr/<nom>.json ET messages/en/<nom>.json,
 * puis l importer ici. Le type Messages en découle : une clé absente du
 * français est une erreur de compilation.
 */
import common from "../../messages/fr/common.json";
import nav from "../../messages/fr/nav.json";
import errors from "../../messages/fr/errors.json";
import seo from "../../messages/fr/seo.json";
import home from "../../messages/fr/home.json";
import consent from "../../messages/fr/consent.json";
import comingSoon from "../../messages/fr/comingSoon.json";
import catalog from "../../messages/fr/catalog.json";
import cart from "../../messages/fr/cart.json";
import groupBuy from "../../messages/fr/groupBuy.json";
import checkout from "../../messages/fr/checkout.json";
import payments from "../../messages/fr/payments.json";
import orders from "../../messages/fr/orders.json";
import account from "../../messages/fr/account.json";
import auth from "../../messages/fr/auth.json";
import messaging from "../../messages/fr/messaging.json";
import ecosystem from "../../messages/fr/ecosystem.json";
import content from "../../messages/fr/content.json";
import legal from "../../messages/fr/legal.json";
import currency from "../../messages/fr/currency.json";

export const frCatalog = {
  common,
  nav,
  errors,
  seo,
  home,
  consent,
  comingSoon,
  catalog,
  cart,
  groupBuy,
  checkout,
  payments,
  orders,
  account,
  auth,
  messaging,
  ecosystem,
  content,
  legal,
  currency,
};

export type Messages = typeof frCatalog;
export type Namespace = keyof Messages;

export const NAMESPACES = Object.keys(frCatalog) as Namespace[];
