
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "../styles/Footer.css";

function MainLayout({
  children,
  cart,
  wishlist,
  currentPage,
  setCurrentPage,
  onProductsClick,
  loggedInUser,
  onLogout,
}) {
  return (
    <>
      <Navbar
        cart={cart}
        wishlist={wishlist}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onProductsClick={onProductsClick}
        loggedInUser={loggedInUser}
        onLogout={onLogout}
      />

      <main>{children}</main>

      <Footer
        onProductsClick={onProductsClick}
        setCurrentPage={setCurrentPage}
      />
    </>
  );
}

export default MainLayout;
