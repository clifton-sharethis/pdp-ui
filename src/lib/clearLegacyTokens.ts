export const clearLegacyTokens = () => {
  deleteCookie("apa_token");
  deleteCookie("apa_user_token");
};

function deleteCookie(name: string) {
  document.cookie = name + "=; Max-Age=0; path=/";
}
